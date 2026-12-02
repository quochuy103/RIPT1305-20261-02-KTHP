import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateStudentDto } from './dto/create-student.dto';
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
}
