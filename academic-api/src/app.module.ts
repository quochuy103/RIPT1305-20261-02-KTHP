import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearningRecordEntity } from './students/entities/learning-record.entity';
import { StudentEntity } from './students/entities/student.entity';
import { StudentsModule } from './students/students.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      username: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? 'root',
      database: process.env.DB_NAME || 'academic_db',
      charset: 'utf8mb4',
      entities: [StudentEntity, LearningRecordEntity],
      synchronize: true,
      extra: {
        allowPublicKeyRetrieval: true,
      },
    }),
    StudentsModule,
  ],
})
export class AppModule {}
