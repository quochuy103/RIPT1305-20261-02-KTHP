import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, CurrentUser, Roles, RolesGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import type { AuthUser } from '../auth/auth.types';
import { InvoiceMailerService } from './invoice-mailer.service';
import { PortalService } from './portal.service';

interface RawInvoice {
  invoiceNumber: string;
  transactionId: string;
  gatewayRef: string | null;
  studentId: string;
  feeId: string;
  feeTitle: string;
  semester: string;
  amount: number;
  method: string;
  transferContent: string;
  paidAt: string;
}

interface RawStudent {
  studentId: string;
  fullName: string;
  email: string;
  major: string;
  cohort: string;
}

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class PortalController {
  constructor(
    private readonly portalService: PortalService,
    private readonly authService: AuthService,
    private readonly invoiceMailer: InvoiceMailerService,
  ) {}

  private assertStudentOwnership(user: AuthUser, studentId: string) {
    if (user.role === 'STUDENT' && user.studentId !== studentId) {
      throw new ForbiddenException(
        'Sinh viên chỉ được phép truy cập dữ liệu của chính mình.',
      );
    }
  }

  @Get('academic/students')
  @Roles('STAFF')
  async getStudents(@Query('major') major?: string) {
    const qs = major ? `?major=${encodeURIComponent(major)}` : '';
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students${qs}`,
    );
    return result.data;
  }

  @Get('academic/students/:studentId')
  @Roles('STUDENT', 'STAFF')
  async getStudentById(
    @Param('studentId') studentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}`,
    );
    const portalAccount = await this.authService.findEmailByStudentId(validId);
    return {
      ...(result.data as Record<string, unknown>),
      portalAccount,
    };
  }

  @Get('academic/students/:studentId/learning')
  @Roles('STUDENT', 'STAFF')
  async getStudentLearning(
    @Param('studentId') studentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}/learning`,
    );
    return result.data;
  }

  @Post('academic/students')
  @Roles('STAFF')
  @HttpCode(HttpStatus.CREATED)
  async createStudent(@Body() body: { studentId?: string; email?: string }) {
    await this.authService.ensureStudentUserAvailable(
      body?.studentId,
      body?.email,
    );
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      '/students',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
    const created = result.data as {
      studentId?: string;
      fullName?: string;
      email?: string;
    };
    if (created?.studentId && created?.fullName) {
      try {
        await this.authService.createStudentUserIfMissing(
          created.studentId,
          created.fullName,
          created.email,
        );
      } catch (err) {
        await this.portalService
          .forwardRequest(
            'Academic API',
            'academic',
            `/students/${encodeURIComponent(created.studentId)}`,
            { method: 'DELETE' },
          )
          .catch(() => undefined);
        throw err;
      }
    }
    return result.data;
  }

  @Patch('academic/students/:studentId')
  @Roles('STAFF')
  async updateStudent(
    @Param('studentId') studentId: string,
    @Body() body: { email?: string },
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    await this.authService.ensureStudentEmailAvailableForUpdate(
      validId,
      body?.email,
    );
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    );
    const updated = result.data as {
      email?: string;
      fullName?: string;
    };
    await this.authService.updateStudentUser(validId, {
      email: updated?.email,
      fullName: updated?.fullName,
    });
    return result.data;
  }

  @Patch('academic/students/:studentId/avatar')
  @Roles('STUDENT', 'STAFF')
  async updateStudentAvatar(
    @Param('studentId') studentId: string,
    @Body() body: { avatarUrl?: string | null },
    @CurrentUser() user: AuthUser,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}/avatar`,
      {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl: body?.avatarUrl ?? null }),
      },
    );
    return result.data;
  }

  @Post('academic/students/:studentId/learning')
  @Roles('STAFF')
  @HttpCode(HttpStatus.CREATED)
  async addLearningRecord(
    @Param('studentId') studentId: string,
    @Body() body: unknown,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}/learning`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
    const saved = result.data as { courseCode?: string; courseName?: string };
    this.portalService.emitNotification({
      studentId: validId,
      title: 'Cập nhật học phần mới',
      message: `Học phần ${saved?.courseCode || ''} (${saved?.courseName || ''}) đã được thêm vào bảng điểm của bạn.`,
      type: 'info',
    });
    return result.data;
  }

  @Patch('academic/students/:studentId/learning/:recordId')
  @Roles('STAFF')
  async updateLearningRecord(
    @Param('studentId') studentId: string,
    @Param('recordId', ParseIntPipe) recordId: number,
    @Body() body: unknown,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}/learning/${recordId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    );
    const updated = result.data as {
      courseCode?: string;
      score?: number | null;
    };
    this.portalService.emitNotification({
      studentId: validId,
      title: 'Cập nhật điểm học phần',
      message: `Môn ${updated?.courseCode || ''} đã được cập nhật${updated?.score !== null && updated?.score !== undefined ? ` (điểm: ${updated.score})` : ''}.`,
      type: 'info',
    });
    return result.data;
  }

  @Delete('academic/students/:studentId/learning/:recordId')
  @Roles('STAFF')
  async deleteLearningRecord(
    @Param('studentId') studentId: string,
    @Param('recordId', ParseIntPipe) recordId: number,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}/learning/${recordId}`,
      {
        method: 'DELETE',
      },
    );
    return result.data;
  }

  @Post('auth/students/:studentId/reset-password')
  @Roles('STAFF')
  @HttpCode(HttpStatus.OK)
  async resetStudentPassword(@Param('studentId') studentId: string) {
    const validId = this.portalService.validateStudentId(studentId);
    return this.authService.resetStudentPassword(validId);
  }

  @Get('finance/tuitions')
  @Roles('STAFF')
  async getAllTuitions(
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    const params = new URLSearchParams();
    if (studentId) params.set('studentId', studentId);
    if (status) params.set('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/tuitions${qs}`,
    );
    return result.data;
  }

  @Post('finance/tuitions')
  @Roles('STAFF')
  @HttpCode(HttpStatus.CREATED)
  async createTuition(@Body() body: unknown) {
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      '/tuitions',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
    const created = result.data as {
      studentId?: string;
      title?: string;
      amount?: number;
    };
    if (created?.studentId) {
      this.portalService.emitNotification({
        studentId: created.studentId,
        title: 'Khoản học phí mới',
        message: `Bạn có khoản thu mới "${created.title || ''}" (${new Intl.NumberFormat('vi-VN').format(created.amount || 0)} đ).`,
        type: 'warning',
      });
    }
    return result.data;
  }

  @Get('finance/tuitions/:studentId')
  @Roles('STUDENT', 'STAFF')
  async getTuitionsByStudentId(
    @Param('studentId') studentId: string,
    @CurrentUser() user: AuthUser,
    @Query('semester') semester?: string,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const qs = semester?.trim()
      ? `?semester=${encodeURIComponent(semester.trim())}`
      : '';
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/tuitions/${encodeURIComponent(validId)}${qs}`,
    );
    return result.data;
  }

  @Post('finance/payments/init/:studentId')
  @Roles('STUDENT', 'STAFF')
  @HttpCode(HttpStatus.CREATED)
  async initPayment(
    @Param('studentId') studentId: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthUser,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/payments/init/${encodeURIComponent(validId)}`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
    return result.data;
  }

  @Get('finance/payments')
  @Roles('STAFF')
  async getPayments(
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    const params = new URLSearchParams();
    if (studentId) params.set('studentId', studentId);
    if (status) params.set('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/payments${qs}`,
    );
    return result.data;
  }

  @Get('finance/payments/student/:studentId')
  @Roles('STUDENT', 'STAFF')
  async getPaymentsByStudentId(
    @Param('studentId') studentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/payments?studentId=${encodeURIComponent(validId)}`,
    );
    return result.data;
  }

  private async buildEnrichedInvoice(transactionId: string, user: AuthUser) {
    const invRes = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/payments/${encodeURIComponent(transactionId)}/invoice`,
    );
    const invoice = invRes.data as RawInvoice;
    this.assertStudentOwnership(user, invoice.studentId);

    let student: RawStudent | null = null;
    try {
      const stuRes = await this.portalService.forwardRequest(
        'Academic API',
        'academic',
        `/students/${encodeURIComponent(invoice.studentId)}`,
      );
      student = stuRes.data as RawStudent;
    } catch {
      student = null;
    }

    const portalEmail = await this.authService.findEmailByStudentId(
      invoice.studentId,
    );

    return {
      ...invoice,
      studentName: student?.fullName || invoice.studentId,
      major: student?.major || null,
      cohort: student?.cohort || null,
      recipientEmail: portalEmail || student?.email || user.email,
    };
  }

  @Get('finance/payments/:transactionId/invoice')
  @Roles('STUDENT', 'STAFF')
  async getPaymentInvoice(
    @Param('transactionId') transactionId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.buildEnrichedInvoice(transactionId, user);
  }

  @Post('finance/payments/:transactionId/send-invoice-email')
  @Roles('STUDENT', 'STAFF')
  @HttpCode(HttpStatus.OK)
  async sendInvoiceEmail(
    @Param('transactionId') transactionId: string,
    @Body() body: { email?: string },
    @CurrentUser() user: AuthUser,
  ) {
    const invoice = await this.buildEnrichedInvoice(transactionId, user);
    const targetEmail = body?.email?.trim() || invoice.recipientEmail;
    return this.invoiceMailer.sendInvoiceEmail({
      recipientEmail: targetEmail,
      invoiceNumber: invoice.invoiceNumber,
      transactionId: invoice.transactionId,
      gatewayRef: invoice.gatewayRef,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      major: invoice.major || undefined,
      cohort: invoice.cohort || undefined,
      feeId: invoice.feeId,
      feeTitle: invoice.feeTitle,
      semester: invoice.semester,
      amount: invoice.amount,
      method: invoice.method,
      paidAt: invoice.paidAt,
    });
  }

  @Get('finance/semesters')
  @Roles('STUDENT', 'STAFF')
  async getSemesters() {
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      '/semesters',
    );
    return result.data;
  }

  @Post('finance/semesters')
  @Roles('STAFF')
  @HttpCode(HttpStatus.CREATED)
  async createSemester(@Body() body: unknown) {
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      '/semesters',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
    return result.data;
  }
}
