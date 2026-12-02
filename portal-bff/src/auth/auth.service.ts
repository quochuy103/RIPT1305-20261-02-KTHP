import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import type { AuthUser, JwtPayload } from './auth.types';

interface DemoAccount extends AuthUser {
  password: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    username: 'SV001',
    password: '123456',
    fullName: 'Nguyễn Văn An',
    role: 'STUDENT',
    studentId: 'SV001',
  },
  {
    username: 'SV002',
    password: '123456',
    fullName: 'Trần Thị Bình',
    role: 'STUDENT',
    studentId: 'SV002',
  },
  {
    username: 'SV003',
    password: '123456',
    fullName: 'Lê Hoàng Cường',
    role: 'STUDENT',
    studentId: 'SV003',
  },
  {
    username: 'SV004',
    password: '123456',
    fullName: 'Phạm Minh Dung',
    role: 'STUDENT',
    studentId: 'SV004',
  },
  {
    username: 'SV005',
    password: '123456',
    fullName: 'Hoàng Gia Huy',
    role: 'STUDENT',
    studentId: 'SV005',
  },
  {
    username: 'daotao',
    password: '123456',
    fullName: 'Cán bộ Phòng Đào tạo',
    role: 'STAFF',
  },
];

@Injectable()
export class AuthService {
  private readonly jwtSecret =
    process.env.JWT_SECRET || 'btl-topic04-jwt-secret';
  private readonly jwtExpiresIn = process.env.JWT_EXPIRES_IN || '30m';

  login(usernameRaw: string, passwordRaw: string) {
    const username = (usernameRaw || '').trim();
    const password = (passwordRaw || '').trim();

    const account = DEMO_ACCOUNTS.find(
      (acc) => acc.username.toLowerCase() === username.toLowerCase(),
    );

    if (!account || account.password !== password) {
      throw new UnauthorizedException(
        'Tên đăng nhập hoặc mật khẩu không chính xác.',
      );
    }

    const user: AuthUser = {
      username: account.username,
      fullName: account.fullName,
      role: account.role,
      ...(account.studentId ? { studentId: account.studentId } : {}),
    };

    const accessToken = jwt.sign(user, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
    const decoded = jwt.decode(accessToken) as JwtPayload;
    const expiresAt = decoded?.exp ? decoded.exp * 1000 : Date.now() + 1800_000;

    return {
      accessToken,
      expiresAt,
      user,
    };
  }

  verifyToken(token: string): AuthUser {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as JwtPayload;
      return {
        username: decoded.username,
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
