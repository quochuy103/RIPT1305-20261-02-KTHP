import {
  Injectable,
  NotFoundException,
  OnModuleDestroy,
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
export class AuthService implements OnModuleDestroy {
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
  ): Promise<string | null> {
    const normalizedId = studentId.trim().toUpperCase();
    const candidateEmail =
      emailRaw && PTIT_EMAIL_REGEX.test(emailRaw.trim())
        ? emailRaw.trim().toLowerCase()
        : this.formatStudentPtitEmail(fullName) ||
          `${normalizedId.toLowerCase()}@ptit.stu.edu.vn`;

    const [existing] = await this.pool.query<UserRow[]>(
      'SELECT id FROM users WHERE LOWER(email) = ? OR studentId = ? LIMIT 1',
      [candidateEmail, normalizedId],
    );
    if (existing.length > 0) {
      return null;
    }

    const defaultHash = this.hashPassword('123456');
    await this.pool.query(
      'INSERT INTO users (email, passwordHash, fullName, role, studentId, isActive) VALUES (?, ?, ?, ?, ?, 1)',
      [candidateEmail, defaultHash, fullName.trim(), 'STUDENT', normalizedId],
    );
    return candidateEmail;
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
