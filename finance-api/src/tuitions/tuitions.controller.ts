import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { PayTuitionDto } from './dto/pay-tuition.dto';
import { TuitionsService } from './tuitions.service';

@Controller()
export class TuitionsController {
  constructor(private readonly tuitionsService: TuitionsService) {}

  @Get('health')
  getHealth() {
    return {
      service: 'finance-api',
      status: 'UP',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('tuitions/:studentId')
  findByStudentId(@Param('studentId') studentId: string) {
    return this.tuitionsService.findByStudentId(studentId);
  }

  @Post('tuitions/:studentId/pay')
  @HttpCode(HttpStatus.OK)
  pay(@Param('studentId') studentId: string, @Body() dto: PayTuitionDto) {
    return this.tuitionsService.pay(studentId, dto);
  }
}
