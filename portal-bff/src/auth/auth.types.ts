export type UserRole = 'STUDENT' | 'STAFF';

export interface AuthUser {
  username: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
}

export interface JwtPayload extends AuthUser {
  iat?: number;
  exp?: number;
}
