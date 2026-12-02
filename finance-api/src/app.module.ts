import * as fs from 'fs';
import * as path from 'path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentTransactionEntity } from './tuitions/entities/payment-transaction.entity';
import { TuitionEntity } from './tuitions/entities/tuition.entity';
import { TuitionsModule } from './tuitions/tuitions.module';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: path.join(dataDir, 'finance.db'),
      entities: [TuitionEntity, PaymentTransactionEntity],
      synchronize: true,
    }),
    TuitionsModule,
  ],
})
export class AppModule {}
