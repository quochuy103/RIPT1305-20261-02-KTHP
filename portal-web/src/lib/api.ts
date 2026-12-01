import type { CreateStudentFormValues } from './schemas';
import type {
  ServicesHealthResponse,
  Student,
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

async function requestBff<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BFF_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new ApiClientError(
      'Không thể kết nối tới Portal BFF (:3000). Vui lòng kiểm tra server.',
      503,
    );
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
  getHealth: () => requestBff<ServicesHealthResponse>('/health'),

  getStudents: (major?: string) => {
    const qs = major ? `?major=${encodeURIComponent(major)}` : '';
    return requestBff<Student[]>(`/academic/students${qs}`);
  },

  getStudentById: (studentId: string) =>
    requestBff<Student>(
      `/academic/students/${encodeURIComponent(studentId.trim().toUpperCase())}`,
    ),

  createStudent: (payload: CreateStudentFormValues) =>
    requestBff<Student>('/academic/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTuitionsByStudentId: (studentId: string) =>
    requestBff<TuitionResponse>(
      `/finance/tuitions/${encodeURIComponent(studentId.trim().toUpperCase())}`,
    ),

  payTuition: (studentId: string, feeId: string, amount: number) =>
    requestBff<TuitionResponse>(
      `/finance/tuitions/${encodeURIComponent(studentId.trim().toUpperCase())}/pay`,
      {
        method: 'POST',
        body: JSON.stringify({ feeId, amount }),
      },
    ),
};
