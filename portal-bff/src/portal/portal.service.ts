import {
  BadRequestException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

const STUDENT_ID_REGEX = /^SV\d{3,6}$/;

@Injectable()
export class PortalService {
  private readonly academicBaseUrl =
    process.env.ACADEMIC_API_URL || 'http://localhost:3001/api';
  private readonly financeBaseUrl =
    process.env.FINANCE_API_URL || 'http://localhost:3002/api';
  private readonly internalSecret =
    process.env.PAYMENT_INTERNAL_SECRET || 'btl-topic04-internal-secret';
  private readonly timeoutMs = 5000;

  validateStudentId(rawId: string): string {
    const normalized = rawId.trim().toUpperCase();
    if (!STUDENT_ID_REGEX.test(normalized)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Mã sinh viên không hợp lệ. Định dạng đúng: SVxxx (ví dụ: SV001).',
        studentId: rawId,
      });
    }
    return normalized;
  }

  async forwardRequest(
    serviceName: 'Academic API' | 'Finance API',
    target: 'academic' | 'finance',
    path: string,
    init?: RequestInit,
  ): Promise<{ status: number; data: unknown }> {
    const baseUrl =
      target === 'academic' ? this.academicBaseUrl : this.financeBaseUrl;
    const url = `${baseUrl}${path}`;

    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(init?.headers || {}),
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        throw new HttpException(payload, response.status);
      }

      return { status: response.status, data: payload };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const isTimeout =
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError');

      throw new ServiceUnavailableException({
        statusCode: 503,
        error: 'Service Unavailable',
        service: serviceName,
        message: isTimeout
          ? `${serviceName} không phản hồi trong ${this.timeoutMs}ms (Timeout).`
          : `Không thể kết nối đến ${serviceName}. Dịch vụ có thể đang tạm ngừng.`,
      });
    }
  }

  emitNotification(payload: {
    studentId?: string;
    toStaff?: boolean;
    title: string;
    message: string;
    type?: 'info' | 'success' | 'warning';
  }) {
    void fetch(`${this.financeBaseUrl}/notifications/emit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': this.internalSecret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2000),
    }).catch(() => undefined);
  }
}
