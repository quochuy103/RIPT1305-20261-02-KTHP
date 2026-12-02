import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { LearningRecordEntity } from './entities/learning-record.entity';
import { StudentEntity } from './entities/student.entity';

const STUDENT_ID_REGEX = /^SV\d{3,6}$/;

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(StudentEntity)
    private readonly studentRepo: Repository<StudentEntity>,
    @InjectRepository(LearningRecordEntity)
    private readonly learningRepo: Repository<LearningRecordEntity>,
  ) {}

  async findAll(major?: string): Promise<StudentEntity[]> {
    if (major && major.trim()) {
      return this.studentRepo
        .createQueryBuilder('student')
        .where('LOWER(student.major) LIKE LOWER(:major)', {
          major: `%${major.trim()}%`,
        })
        .orderBy('student.studentId', 'ASC')
        .getMany();
    }
    return this.studentRepo.find({ order: { studentId: 'ASC' } });
  }

  async findOne(rawId: string): Promise<StudentEntity> {
    const studentId = rawId.trim().toUpperCase();
    if (!STUDENT_ID_REGEX.test(studentId)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Mã sinh viên không hợp lệ. Định dạng đúng: SVxxx (ví dụ: SV001).',
        studentId: rawId,
      });
    }

    const student = await this.studentRepo.findOne({ where: { studentId } });
    if (!student) {
      throw new NotFoundException({
        statusCode: 404,
        error: 'Not Found',
        message: `Không tìm thấy sinh viên có mã ${studentId}.`,
        studentId,
      });
    }
    return student;
  }

  async create(dto: CreateStudentDto): Promise<StudentEntity> {
    const existingById = await this.studentRepo.findOne({
      where: { studentId: dto.studentId },
    });
    if (existingById) {
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `Mã sinh viên ${dto.studentId} đã tồn tại.`,
      });
    }

    const existingByEmail = await this.studentRepo.findOne({
      where: { email: dto.email },
    });
    if (existingByEmail) {
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `Email ${dto.email} đã được sử dụng.`,
      });
    }

    const entity = this.studentRepo.create({
      ...dto,
      academicStatus: dto.academicStatus ?? 'ACTIVE',
    });
    return this.studentRepo.save(entity);
  }

  async update(rawId: string, dto: UpdateStudentDto): Promise<StudentEntity> {
    const student = await this.findOne(rawId);

    if (dto.email && dto.email !== student.email) {
      const existingByEmail = await this.studentRepo.findOne({
        where: { email: dto.email },
      });
      if (existingByEmail) {
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `Email ${dto.email} đã được sử dụng.`,
        });
      }
    }

    Object.assign(student, dto);
    return this.studentRepo.save(student);
  }

  async getLearningRecords(rawId: string) {
    const student = await this.findOne(rawId);
    const courses = await this.learningRepo.find({
      where: { studentId: student.studentId },
      order: { semester: 'DESC', courseCode: 'ASC' },
    });

    const completedCredits = courses
      .filter((c) => c.status === 'PASSED')
      .reduce((sum, c) => sum + c.credits, 0);
    const inProgressCredits = courses
      .filter((c) => c.status === 'IN_PROGRESS')
      .reduce((sum, c) => sum + c.credits, 0);

    return {
      studentId: student.studentId,
      fullName: student.fullName,
      major: student.major,
      cohort: student.cohort,
      gpa: student.gpa,
      academicStatus: student.academicStatus,
      summary: {
        completedCredits,
        inProgressCredits,
        totalCourses: courses.length,
      },
      courses,
    };
  }
}
