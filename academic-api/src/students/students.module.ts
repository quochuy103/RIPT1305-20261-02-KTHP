import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearningRecordEntity } from './entities/learning-record.entity';
import { StudentEntity } from './entities/student.entity';
import { StudentsController } from './students.controller';
import { StudentsSeed } from './students.seed';
import { StudentsService } from './students.service';

@Module({
  imports: [TypeOrmModule.forFeature([StudentEntity, LearningRecordEntity])],
  controllers: [StudentsController],
  providers: [StudentsService, StudentsSeed],
})
export class StudentsModule {}
