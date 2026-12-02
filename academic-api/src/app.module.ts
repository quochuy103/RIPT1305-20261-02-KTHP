import * as fs from 'fs';
import * as path from 'path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearningRecordEntity } from './students/entities/learning-record.entity';
import { StudentEntity } from './students/entities/student.entity';
import { StudentsModule } from './students/students.module';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: path.join(dataDir, 'academic.db'),
      entities: [StudentEntity, LearningRecordEntity],
      synchronize: true,
    }),
    StudentsModule,
  ],
})
export class AppModule {}
