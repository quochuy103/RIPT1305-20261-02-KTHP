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
  private readonly timeoutMs = 2500;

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

  async checkServicesHealth() {
    const checkOne = async (
      name: string,
      url: string,
    ): Promise<'UP' | 'DOWN'> => {
      try {
        const res = await fetch(`${url}/health`, {
          signal: AbortSignal.timeout(1500),
        });
        return res.ok ? 'UP' : 'DOWN';
      } catch {
        return 'DOWN';
      }
    };

    const [academic, finance] = await Promise.all([
      checkOne('academic-api', this.academicBaseUrl),
      checkOne('finance-api', this.financeBaseUrl),
    ]);

    return {
      gateway: 'UP',
      services: { academic, finance },
      timestamp: new Date().toISOString(),
    };
  }
}
