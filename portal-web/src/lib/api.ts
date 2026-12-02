import type {
  CreateSemesterFormValues,
  CreateStudentFormValues,
  CreateTuitionFormValues,
  LoginFormValues,
  UpdateStudentFormValues,
} from './schemas';
import { useAuthStore } from '@/stores/useAuthStore';
import type {
  ChangePasswordResponse,
  InvoiceDetail,
  LearningRecordsResponse,
  LoginResponse,
  PaymentInitResponse,
  PaymentTransaction,
  SemesterItem,
  SendInvoiceEmailResponse,
  Student,
  TuitionItem,
  TuitionResponse,
} from '@/types/portal';

const BFF_BASE_URL =
  import.meta.env.VITE_BFF_URL || 'http://localhost:3000/api';

export class ApiClientError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.payload = payload;
  }
}

function redirectToLoginOnExpire() {
  useAuthStore.getState().logout('expired');
  if (window.location.pathname !== '/login') {
    const redirect = encodeURIComponent(
      window.location.pathname + window.location.search,
    );
    window.location.replace(`/login?redirect=${redirect}&reason=expired`);
  }
}

async function requestBff<T>(
  path: string,
  init?: RequestInit & { skipAuth?: boolean },
): Promise<T> {
  const { skipAuth, ...fetchInit } = init || {};
  const authState = useAuthStore.getState();

  if (!skipAuth && authState.isTokenExpired()) {
    redirectToLoginOnExpire();
    throw new ApiClientError('Phiên đăng nhập đã hết hạn.', 401);
  }

  const headers: Record<string, string> = {
    ...(fetchInit.body ? { 'Content-Type': 'application/json' } : {}),
    ...(!skipAuth && authState.accessToken
      ? { Authorization: `Bearer ${authState.accessToken}` }
      : {}),
    ...((fetchInit.headers as Record<string, string>) || {}),
  };

  let response: Response;
  try {
    response = await fetch(`${BFF_BASE_URL}${path}`, {
      ...fetchInit,
      cache: 'no-store',
      headers,
    });
  } catch {
    throw new ApiClientError(
      'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.',
      503,
    );
  }

  if (response.status === 401 && !skipAuth) {
    redirectToLoginOnExpire();
    throw new ApiClientError('Phiên đăng nhập đã hết hạn.', 401);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const rawMsg =
      typeof data === 'object' && data !== null && 'message' in data
        ? (data as { message: string | string[] }).message
        : `Lỗi HTTP ${response.status}`;
    const message = Array.isArray(rawMsg) ? rawMsg.join(', ') : String(rawMsg);
    throw new ApiClientError(message, response.status, data);
  }

  return data as T;
}

export const portalApi = {
  login: (payload: LoginFormValues) =>
    requestBff<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),

  changePassword: (payload: { oldPassword: string; newPassword: string }) =>
    requestBff<ChangePasswordResponse>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getStudents: (major?: string) => {
    const qs = major ? `?major=${encodeURIComponent(major)}` : '';
    return requestBff<Student[]>(`/academic/students${qs}`);
  },

  getStudentById: (studentId: string) =>
    requestBff<Student>(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}`,
    ),

  getLearningRecords: (studentId: string) =>
    requestBff<LearningRecordsResponse>(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}/learning`,
    ),

  createStudent: (payload: CreateStudentFormValues) =>
    requestBff<Student>('/academic/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStudent: (studentId: string, payload: UpdateStudentFormValues) =>
    requestBff<Student>(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),

  updateStudentAvatar: (studentId: string, avatarUrl: string | null) =>
    requestBff<Student>(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}/avatar`,
      {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl }),
      },
    ),

  addLearningRecord: (
    studentId: string,
    payload: {
      courseCode: string;
      courseName: string;
      credits: number;
      semester: string;
      score?: number | null;
      status?: 'PASSED' | 'IN_PROGRESS' | 'FAILED';
    },
  ) =>
    requestBff(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}/learning`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  updateLearningRecord: (
    studentId: string,
    recordId: number,
    payload: {
      courseName?: string;
      credits?: number;
      semester?: string;
      score?: number | null;
      status?: 'PASSED' | 'IN_PROGRESS' | 'FAILED';
    },
  ) =>
    requestBff(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}/learning/${recordId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),

  deleteLearningRecord: (studentId: string, recordId: number) =>
    requestBff<{ deleted: true; id: number }>(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}/learning/${recordId}`,
      {
        method: 'DELETE',
      },
    ),

  resetStudentPassword: (studentId: string) =>
    requestBff<{ message: string; email: string }>(
      `/auth/students/${encodeURIComponent(studentId.trim().toUpperCase())}/reset-password`,
      {
        method: 'POST',
      },
    ),

  getAllTuitions: (filters?: { studentId?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.studentId?.trim()) {
      params.set('studentId', filters.studentId.trim().toUpperCase());
    }
    if (filters?.status?.trim() && filters.status !== 'ALL') {
      params.set('status', filters.status.trim());
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    return requestBff<TuitionItem[]>(`/finance/tuitions${qs}`);
  },

  createTuition: (payload: CreateTuitionFormValues) =>
    requestBff<TuitionItem>('/finance/tuitions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTuitionsByStudentId: (studentId: string, semester?: string) => {
    const qs =
      semester && semester !== 'ALL'
        ? `?semester=${encodeURIComponent(semester)}`
        : '';
    return requestBff<TuitionResponse>(
      `/finance/tuitions/${encodeURIComponent(studentId.trim().toUpperCase())}${qs}`,
    );
  },

  getStudentPayments: (studentId: string) =>
    requestBff<PaymentTransaction[]>(
      `/finance/payments/student/${encodeURIComponent(studentId.trim().toUpperCase())}`,
    ),

  getPaymentInvoice: (transactionId: string) =>
    requestBff<InvoiceDetail>(
      `/finance/payments/${encodeURIComponent(transactionId)}/invoice`,
    ),

  sendInvoiceEmail: (transactionId: string, email?: string) =>
    requestBff<SendInvoiceEmailResponse>(
      `/finance/payments/${encodeURIComponent(transactionId)}/send-invoice-email`,
      {
        method: 'POST',
        body: JSON.stringify(email ? { email } : {}),
      },
    ),

  initOneTimePayment: (
    studentId: string,
    feeId: string,
    method: 'VIETQR' | 'VNPAY' | 'MOMO' = 'VIETQR',
  ) =>
    requestBff<PaymentInitResponse>(
      `/finance/payments/init/${encodeURIComponent(studentId.trim().toUpperCase())}`,
      {
        method: 'POST',
        body: JSON.stringify({ feeId, method }),
      },
    ),

  getPayments: (filters?: { studentId?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.studentId?.trim()) {
      params.set('studentId', filters.studentId.trim().toUpperCase());
    }
    if (filters?.status?.trim() && filters.status !== 'ALL') {
      params.set('status', filters.status.trim());
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    return requestBff<PaymentTransaction[]>(`/finance/payments${qs}`);
  },

  getSemesters: () => requestBff<SemesterItem[]>('/finance/semesters'),

  createSemester: (payload: CreateSemesterFormValues) =>
    requestBff<SemesterItem>('/finance/semesters', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
