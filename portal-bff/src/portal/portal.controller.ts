import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { PortalService } from './portal.service';

@Controller()
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get('health')
  getHealth() {
    return this.portalService.checkServicesHealth();
  }

  @Get('academic/students')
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
  async getStudentById(@Param('studentId') studentId: string) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Academic API',
      'academic',
      `/students/${encodeURIComponent(validId)}`,
    );
    return result.data;
  }

  @Post('academic/students')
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
    return result.data;
  }

  @Get('finance/tuitions/:studentId')
  async getTuitionsByStudentId(@Param('studentId') studentId: string) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/tuitions/${encodeURIComponent(validId)}`,
    );
    return result.data;
  }

  @Post('finance/tuitions/:studentId/pay')
  @HttpCode(HttpStatus.OK)
  async payTuition(
    @Param('studentId') studentId: string,
    @Body() body: unknown,
  ) {
    const validId = this.portalService.validateStudentId(studentId);
    const result = await this.portalService.forwardRequest(
      'Finance API',
      'finance',
      `/tuitions/${encodeURIComponent(validId)}/pay`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
    return result.data;
  }
}
