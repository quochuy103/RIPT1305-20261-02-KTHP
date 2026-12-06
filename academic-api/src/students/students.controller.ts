import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateLearningRecordDto } from './dto/create-learning-record.dto';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { UpdateLearningRecordDto } from './dto/update-learning-record.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { StudentsService } from './students.service';

@Controller()
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get('health')
  getHealth() {
    return {
      service: 'academic-api',
      status: 'UP',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('students')
  findAll(@Query('major') major?: string) {
    return this.studentsService.findAll(major);
  }

  @Get('students/:studentId')
  findOne(@Param('studentId') studentId: string) {
    return this.studentsService.findOne(studentId);
  }

  @Get('students/:studentId/learning')
  getLearning(@Param('studentId') studentId: string) {
    return this.studentsService.getLearningRecords(studentId);
  }

  @Post('students')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  @Patch('students/:studentId')
  update(
    @Param('studentId') studentId: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.studentsService.update(studentId, dto);
  }

  @Delete('students/:studentId')
  remove(@Param('studentId') studentId: string) {
    return this.studentsService.remove(studentId);
  }

  @Patch('students/:studentId/avatar')
  updateAvatar(
    @Param('studentId') studentId: string,
    @Body() dto: UpdateAvatarDto,
  ) {
    return this.studentsService.updateAvatar(
      studentId,
      dto?.avatarUrl ?? null,
    );
  }

  @Post('students/:studentId/learning')
  @HttpCode(HttpStatus.CREATED)
  addLearningRecord(
    @Param('studentId') studentId: string,
    @Body() dto: CreateLearningRecordDto,
  ) {
    return this.studentsService.addLearningRecord(studentId, dto);
  }

  @Patch('students/:studentId/learning/:recordId')
  updateLearningRecord(
    @Param('studentId') studentId: string,
    @Param('recordId', ParseIntPipe) recordId: number,
    @Body() dto: UpdateLearningRecordDto,
  ) {
    return this.studentsService.updateLearningRecord(studentId, recordId, dto);
  }

  @Delete('students/:studentId/learning/:recordId')
  deleteLearningRecord(
    @Param('studentId') studentId: string,
    @Param('recordId', ParseIntPipe) recordId: number,
  ) {
    return this.studentsService.deleteLearningRecord(studentId, recordId);
  }
}
