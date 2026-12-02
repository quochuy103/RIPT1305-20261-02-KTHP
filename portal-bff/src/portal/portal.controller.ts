import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, CurrentUser, Roles, RolesGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import type { AuthUser } from '../auth/auth.types';
import { PortalService } from './portal.service';

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class PortalController {
  constructor(
    private readonly portalService: PortalService,
    private readonly authService: AuthService,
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
    return result.data;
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
  async createStudent(@Body() body: unknown) {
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
      await this.authService.createStudentUserIfMissing(
        created.studentId,
        created.fullName,
        created.email,
      );
    }
    return result.data;
  }

  @Patch('academic/students/:studentId')
  @Roles('STAFF')
  async updateStudent(
    @Param('studentId') studentId: string,
    @Body() body: unknown,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    );
    return result.data;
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
    return result.data;
  }

  @Get('finance/tuitions/:studentId')
  @Roles('STUDENT', 'STAFF')
  async getTuitionsByStudentId(
    @Param('studentId') studentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    this.assertStudentOwnership(user, validId);
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/tuitions/${encodeURIComponent(validId)}`,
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
}
