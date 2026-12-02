export type AcademicStatus = 'ACTIVE' | 'RESERVED' | 'GRADUATED';
export type TuitionStatus = 'PAID' | 'PARTIAL' | 'UNPAID';
export type ServiceStatus = 'UP' | 'DOWN' | 'UNKNOWN';
export type UserRole = 'STUDENT' | 'STAFF';
export type PaymentTxStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';

export interface AuthUser {
  sub?: number;
  email?: string;
  username: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresAt: number;
  user: AuthUser;
}

export interface ChangePasswordResponse {
  message: string;
}

export interface Student {
  studentId: string;
  fullName: string;
  email: string;
  major: string;
  className?: string;
  cohort: string;
  gpa: number;
  academicStatus: AcademicStatus;
  portalAccount?: string | null;
  avatarUrl?: string | null;
}

export interface CourseRecord {
  id: number;
  studentId: string;
  courseCode: string;
  courseName: string;
  credits: number;
  semester: string;
  score: number | null;
  status: 'PASSED' | 'IN_PROGRESS' | 'FAILED';
}

export interface LearningRecordsResponse {
  studentId: string;
  fullName: string;
  major: string;
  cohort: string;
  gpa: number;
  academicStatus: AcademicStatus;
  summary: {
    completedCredits: number;
    inProgressCredits: number;
    totalCourses: number;
  };
  courses: CourseRecord[];
}

export interface TuitionItem {
  feeId: string;
  studentId: string;
  semester: string;
  title: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: TuitionStatus;
}

export interface SemesterSummary {
  semester: string;
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
  itemsCount: number;
  paidCount: number;
}

export interface SemesterItem {
  id: number;
  name: string;
  academicYear: string;
  isActive: number;
}

export interface TuitionResponse {
  studentId: string;
  currency: 'VND';
  semesters?: string[];
  semesterSummaries?: SemesterSummary[];
  summary: {
    totalAmount: number;
    paidAmount: number;
    remainingDebt: number;
  };
  items: TuitionItem[];
}

export interface InvoiceDetail {
  invoiceNumber: string;
  transactionId: string;
  gatewayRef: string | null;
  studentId: string;
  studentName: string;
  major: string | null;
  cohort: string | null;
  feeId: string;
  feeTitle: string;
  semester: string;
  amount: number;
  method: string;
  transferContent: string;
  paidAt: string;
  recipientEmail: string;
}

export interface SendInvoiceEmailResponse {
  sent: boolean;
  mode: 'smtp' | 'simulated';
  recipientEmail: string;
  message: string;
}

export interface PaymentInitResponse {
  transactionId: string;
  studentId: string;
  feeId: string;
  title: string;
  amount: number;
  method: 'VIETQR' | 'VNPAY' | 'MOMO';
  transferContent: string;
  status: PaymentTxStatus;
  expiresAt: string;
  qrUrl: string;
}

export interface PaymentTransaction {
  transactionId: string;
  studentId: string;
  feeId: string;
  amount: number;
  method: 'VIETQR' | 'VNPAY' | 'MOMO';
  transferContent: string;
  status: PaymentTxStatus;
  expiresAt: string;
  gatewayRef: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PaymentUpdatedEvent {
  transactionId: string;
  studentId: string;
  feeId: string;
  status: PaymentTxStatus;
  amount: number;
  gatewayRef: string | null;
  completedAt: string | null;
}

export interface SliceResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  httpStatus: number | null;
  fromCache: boolean;
}
