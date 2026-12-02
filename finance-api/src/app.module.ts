import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentTransactionEntity } from './tuitions/entities/payment-transaction.entity';
import { SemesterEntity } from './tuitions/entities/semester.entity';
import { TuitionEntity } from './tuitions/entities/tuition.entity';
import { TuitionsModule } from './tuitions/tuitions.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      username: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? 'root',
      database: process.env.DB_NAME || 'finance_db',
      charset: 'utf8mb4',
      entities: [TuitionEntity, PaymentTransactionEntity, SemesterEntity],
      synchronize: true,
      extra: {
        allowPublicKeyRetrieval: true,
      },
    }),
    TuitionsModule,
  ],
})
export class AppModule {}
