export type UserRole = 'STUDENT' | 'STAFF';

export interface AuthUser {
  sub: number;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
}

export interface JwtPayload extends AuthUser {
  iat?: number;
  exp?: number;
}
