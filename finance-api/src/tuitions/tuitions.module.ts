import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentTransactionEntity } from './entities/payment-transaction.entity';
import { TuitionEntity } from './entities/tuition.entity';
import { PaymentsGateway } from './payments.gateway';
import { TuitionsController } from './tuitions.controller';
import { TuitionsSeed } from './tuitions.seed';
import { TuitionsService } from './tuitions.service';

@Module({
  imports: [TypeOrmModule.forFeature([TuitionEntity, PaymentTransactionEntity])],
  controllers: [TuitionsController],
  providers: [TuitionsService, TuitionsSeed, PaymentsGateway],
})
export class TuitionsModule {}
