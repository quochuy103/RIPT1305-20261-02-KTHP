export type AcademicStatus = 'ACTIVE' | 'RESERVED' | 'GRADUATED';
export type TuitionStatus = 'PAID' | 'PARTIAL' | 'UNPAID';
export type ServiceStatus = 'UP' | 'DOWN' | 'UNKNOWN';

export interface Student {
  studentId: string;
  fullName: string;
  email: string;
  major: string;
  cohort: string;
  gpa: number;
  academicStatus: AcademicStatus;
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

export interface TuitionResponse {
  studentId: string;
  currency: 'VND';
  summary: {
    totalAmount: number;
    paidAmount: number;
    remainingDebt: number;
  };
  items: TuitionItem[];
}

export interface ServicesHealthResponse {
  gateway: 'UP' | 'DOWN';
  services: {
    academic: 'UP' | 'DOWN';
    finance: 'UP' | 'DOWN';
  };
  timestamp: string;
}

export interface SliceResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  httpStatus: number | null;
  fromCache: boolean;
}
