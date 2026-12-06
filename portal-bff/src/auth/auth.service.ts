import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import * as mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2/promise';
import type { AuthUser, JwtPayload, UserRole } from './auth.types';

interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  studentId: string | null;
  isActive: number;
}

const PTIT_EMAIL_REGEX = /^[^@\s]+@ptit\.stu\.edu\.vn$/i;

@Injectable()
export class AuthService implements OnModuleInit, OnModuleDestroy {
  private readonly jwtSecret =
    process.env.JWT_SECRET || 'btl-topic04-jwt-secret';
  private readonly jwtExpiresIn = process.env.JWT_EXPIRES_IN || '30m';

  private readonly pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '103206',
    database: process.env.DB_NAME || 'academic_db',
    waitForConnections: true,
    connectionLimit: 10,
  });

  async onModuleInit() {
    await this.ensureUsersTable();
    await this.seedDefaultUsersIfEmpty();
  }

  private async ensureUsersTable() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT NOT NULL AUTO_INCREMENT,
        email VARCHAR(120) NOT NULL,
        passwordHash VARCHAR(255) NOT NULL,
        fullName VARCHAR(120) NOT NULL,
        role ENUM('STUDENT', 'STAFF') NOT NULL,
        studentId VARCHAR(16) NULL,
        isActive TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_users_email (email),
        KEY idx_users_studentId (studentId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  private async seedDefaultUsersIfEmpty() {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM users',
    );
    const count = Number(rows[0]?.cnt ?? 0);
    if (count > 0) return;

    const defaultHash = this.hashPassword('123456');
    const defaults: Array<[string, string, UserRole, string | null]> = [
      ['an.n.v.sv001@ptit.stu.edu.vn', 'Nguyễn Văn An', 'STUDENT', 'SV001'],
      ['binh.t.t.sv002@ptit.stu.edu.vn', 'Trần Thị Bình', 'STUDENT', 'SV002'],
      ['cuong.l.h.sv003@ptit.stu.edu.vn', 'Lê Hoàng Cường', 'STUDENT', 'SV003'],
      ['dung.p.m.sv004@ptit.stu.edu.vn', 'Phạm Minh Dung', 'STUDENT', 'SV004'],
      ['huy.h.g.sv005@ptit.stu.edu.vn', 'Hoàng Gia Huy', 'STUDENT', 'SV005'],
      ['lan.v.t.sv006@ptit.stu.edu.vn', 'Vũ Thị Lan', 'STUDENT', 'SV006'],
      ['bao.d.q.sv007@ptit.stu.edu.vn', 'Đặng Quốc Bảo', 'STUDENT', 'SV007'],
      ['mai.b.n.sv008@ptit.stu.edu.vn', 'Bùi Ngọc Mai', 'STUDENT', 'SV008'],
      ['thinh.n.d.sv009@ptit.stu.edu.vn', 'Ngô Đức Thịnh', 'STUDENT', 'SV009'],
      ['vy.d.t.sv010@ptit.stu.edu.vn', 'Đinh Thảo Vy', 'STUDENT', 'SV010'],
      ['daotao1@ptit.stu.edu.vn', 'Cán bộ Phòng Đào tạo', 'STAFF', null],
    ];

    for (const [email, fullName, role, studentId] of defaults) {
      await this.pool.query(
        'INSERT IGNORE INTO users (email, passwordHash, fullName, role, studentId, isActive) VALUES (?, ?, ?, ?, ?, 1)',
        [email, defaultHash, fullName, role, studentId],
      );
    }
  }

  async ensureStudentUserAvailable(
    studentId?: string,
    emailRaw?: string,
  ): Promise<void> {
    const normalizedId = (studentId || '').trim().toUpperCase();
    const candidateEmail = (emailRaw || '').trim().toLowerCase();
    if (!normalizedId && !candidateEmail) return;

    const [existing] = await this.pool.query<UserRow[]>(
      'SELECT id, email, studentId FROM users WHERE LOWER(email) = ? OR studentId = ? LIMIT 1',
      [candidateEmail, normalizedId],
    );
    if (existing.length > 0) {
      const dup = existing[0];
      if (candidateEmail && dup.email.toLowerCase() === candidateEmail) {
        throw new ConflictException(
          `Email ${candidateEmail} đã tồn tại trong hệ thống tài khoản.`,
        );
      }
      throw new ConflictException(
        `Tài khoản cho sinh viên ${normalizedId} đã tồn tại.`,
      );
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `scrypt$${salt}$${derived}`;
  }

  verifyPassword(password: string, storedHash: string): boolean {
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      return false;
    }
    const [, salt, originalHex] = parts;
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const originalBuf = Buffer.from(originalHex, 'hex');
    if (derivedBuf.length !== originalBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  }

  async login(emailRaw: string, passwordRaw: string) {
    const email = (emailRaw || '').trim().toLowerCase();
    const password = (passwordRaw || '').trim();

    if (!PTIT_EMAIL_REGEX.test(email)) {
      throw new UnauthorizedException(
        'Email đăng nhập phải đúng chuẩn ...@ptit.stu.edu.vn.',
      );
    }

    const [rows] = await this.pool.query<UserRow[]>(
      'SELECT id, email, passwordHash, fullName, role, studentId, isActive FROM users WHERE LOWER(email) = ? LIMIT 1',
      [email],
    );

    const account = rows[0];
    if (!account || !this.verifyPassword(password, account.passwordHash)) {
      throw new UnauthorizedException(
        'Email hoặc mật khẩu không chính xác.',
      );
    }

    if (!account.isActive) {
      throw new UnauthorizedException('Tài khoản hiện đang bị khóa.');
    }

    const user: AuthUser = {
      sub: account.id,
      email: account.email,
      username: account.email,
      fullName: account.fullName,
      role: account.role,
      ...(account.studentId ? { studentId: account.studentId } : {}),
    };

    const accessToken = jwt.sign(user, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
    const decoded = jwt.decode(accessToken) as unknown as JwtPayload;
    const expiresAt = decoded?.exp ? decoded.exp * 1000 : Date.now() + 1800_000;

    return {
      accessToken,
      expiresAt,
      user,
    };
  }

  async changePassword(
    userId: number,
    oldPasswordRaw: string,
    newPasswordRaw: string,
  ) {
    const oldPassword = (oldPasswordRaw || '').trim();
    const newPassword = (newPasswordRaw || '').trim();

    const [rows] = await this.pool.query<UserRow[]>(
      'SELECT id, passwordHash, isActive FROM users WHERE id = ? LIMIT 1',
      [userId],
    );
    const account = rows[0];
    if (!account || !account.isActive) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    if (!this.verifyPassword(oldPassword, account.passwordHash)) {
      throw new UnauthorizedException('Mật khẩu hiện tại không chính xác.');
    }

    const nextHash = this.hashPassword(newPassword);
    await this.pool.query('UPDATE users SET passwordHash = ? WHERE id = ?', [
      nextHash,
      userId,
    ]);

    return { message: 'Đổi mật khẩu thành công.' };
  }

  private formatStudentPtitEmail(fullName: string): string | null {
    const parts = fullName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return null;
    if (parts.length === 1) return `${parts[0]}@ptit.stu.edu.vn`;
    const givenName = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map((p) => p[0]);
    return `${[givenName, ...initials].join('.')}@ptit.stu.edu.vn`;
  }

  async createStudentUserIfMissing(
    studentId: string,
    fullName: string,
    emailRaw?: string,
  ): Promise<string> {
    const normalizedId = studentId.trim().toUpperCase();
    const candidateEmail = (emailRaw || '').trim().toLowerCase();
    if (!candidateEmail || !PTIT_EMAIL_REGEX.test(candidateEmail)) {
      throw new BadRequestException(
        'Email sinh viên phải đúng chuẩn ...@ptit.stu.edu.vn (VD: an.n.v.sv001@ptit.stu.edu.vn).',
      );
    }

    const [existing] = await this.pool.query<UserRow[]>(
      'SELECT id, email, studentId FROM users WHERE LOWER(email) = ? OR studentId = ? LIMIT 1',
      [candidateEmail, normalizedId],
    );
    if (existing.length > 0) {
      const dup = existing[0];
      if (dup.email.toLowerCase() === candidateEmail) {
        throw new ConflictException(
          `Email ${candidateEmail} đã tồn tại trong hệ thống tài khoản.`,
        );
      }
      throw new ConflictException(
        `Tài khoản cho sinh viên ${normalizedId} đã tồn tại.`,
      );
    }

    const defaultHash = this.hashPassword('123456');
    await this.pool.query(
      'INSERT INTO users (email, passwordHash, fullName, role, studentId, isActive) VALUES (?, ?, ?, ?, ?, 1)',
      [candidateEmail, defaultHash, fullName.trim(), 'STUDENT', normalizedId],
    );
    return candidateEmail;
  }

  async ensureStudentEmailAvailableForUpdate(
    studentId: string,
    emailRaw?: string,
  ): Promise<void> {
    const nextEmail = emailRaw?.trim().toLowerCase();
    if (!nextEmail) return;
    if (!PTIT_EMAIL_REGEX.test(nextEmail)) {
      throw new BadRequestException(
        'Email sinh viên phải đúng chuẩn ...@ptit.stu.edu.vn.',
      );
    }
    const normalizedId = studentId.trim().toUpperCase();
    const [conflicts] = await this.pool.query<UserRow[]>(
      'SELECT id FROM users WHERE LOWER(email) = ? AND (studentId IS NULL OR studentId <> ?) LIMIT 1',
      [nextEmail, normalizedId],
    );
    if (conflicts.length > 0) {
      throw new ConflictException(
        `Email ${nextEmail} đã được sử dụng bởi tài khoản khác.`,
      );
    }
  }

  async updateStudentUser(
    studentId: string,
    updates: { email?: string; fullName?: string },
  ): Promise<void> {
    const normalizedId = studentId.trim().toUpperCase();
    const nextEmail = updates.email?.trim().toLowerCase();
    const nextFullName = updates.fullName?.trim();

    if (!nextEmail && !nextFullName) return;

    if (nextEmail) {
      if (!PTIT_EMAIL_REGEX.test(nextEmail)) {
        throw new BadRequestException(
          'Email sinh viên phải đúng chuẩn ...@ptit.stu.edu.vn.',
        );
      }
      const [conflicts] = await this.pool.query<UserRow[]>(
        'SELECT id FROM users WHERE LOWER(email) = ? AND (studentId IS NULL OR studentId <> ?) LIMIT 1',
        [nextEmail, normalizedId],
      );
      if (conflicts.length > 0) {
        throw new ConflictException(
          `Email ${nextEmail} đã được sử dụng bởi tài khoản khác.`,
        );
      }
    }

    const fields: string[] = [];
    const params: unknown[] = [];
    if (nextEmail) {
      fields.push('email = ?');
      params.push(nextEmail);
    }
    if (nextFullName) {
      fields.push('fullName = ?');
      params.push(nextFullName);
    }
    params.push(normalizedId);

    await this.pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE studentId = ? AND role = 'STUDENT'`,
      params,
    );
  }

  async findEmailByStudentId(studentId: string): Promise<string | null> {
    const normalizedId = studentId.trim().toUpperCase();
    const [rows] = await this.pool.query<UserRow[]>(
      'SELECT email FROM users WHERE studentId = ? AND isActive = 1 LIMIT 1',
      [normalizedId],
    );
    return rows[0]?.email ?? null;
  }

  async resetStudentPassword(
    studentId: string,
  ): Promise<{ message: string; email: string }> {
    const normalizedId = studentId.trim().toUpperCase();
    const [rows] = await this.pool.query<UserRow[]>(
      'SELECT id, email FROM users WHERE studentId = ? AND isActive = 1 LIMIT 1',
      [normalizedId],
    );
    const account = rows[0];
    if (!account) {
      throw new NotFoundException(
        `Không tìm thấy tài khoản cổng của sinh viên ${normalizedId}.`,
      );
    }

    const defaultHash = this.hashPassword('123456');
    await this.pool.query('UPDATE users SET passwordHash = ? WHERE id = ?', [
      defaultHash,
      account.id,
    ]);
    return {
      message: `Đã đặt lại mật khẩu mặc định (123456) cho tài khoản ${account.email}.`,
      email: account.email,
    };
  }

  verifyToken(token: string): AuthUser {
    try {
      const decoded = jwt.verify(
        token,
        this.jwtSecret,
      ) as unknown as JwtPayload;
      return {
        sub: decoded.sub,
        email: decoded.email || decoded.username,
        username: decoded.username || decoded.email,
        fullName: decoded.fullName,
        role: decoded.role,
        ...(decoded.studentId ? { studentId: decoded.studentId } : {}),
      };
    } catch {
      throw new UnauthorizedException(
        'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.',
      );
    }
  }
}
