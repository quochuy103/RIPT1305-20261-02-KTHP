import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CreateTuitionDto } from './dto/create-tuition.dto';
import { InitPaymentDto } from './dto/init-payment.dto';
import { PayTuitionDto } from './dto/pay-tuition.dto';
import { TuitionsService, type WebhookPayload } from './tuitions.service';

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

  @Get('tuitions')
  findAll(
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    return this.tuitionsService.findAll({ studentId, status });
  }

  @Post('tuitions')
  @HttpCode(HttpStatus.CREATED)
  createTuition(@Body() dto: CreateTuitionDto) {
    return this.tuitionsService.createTuition(dto);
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

  @Post('payments/init/:studentId')
  @HttpCode(HttpStatus.CREATED)
  initPayment(
    @Param('studentId') studentId: string,
    @Body() dto: InitPaymentDto,
  ) {
    return this.tuitionsService.initOneTimePayment(studentId, dto);
  }

  @Post('payments/webhook')
  @HttpCode(HttpStatus.OK)
  handleWebhook(
    @Headers('x-webhook-signature') signature: string | undefined,
    @Body() payload: WebhookPayload,
  ) {
    return this.tuitionsService.handleWebhook(signature, payload);
  }

  @Get('payments')
  findPayments(
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    return this.tuitionsService.findPayments({ studentId, status });
  }
}
