import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { CreateLearningRecordDto } from './dto/create-learning-record.dto';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateLearningRecordDto } from './dto/update-learning-record.dto';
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
    private readonly dataSource: DataSource,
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

  private async recalculateGpa(
    student: StudentEntity,
    manager?: EntityManager,
  ): Promise<void> {
    const learningRepo = manager
      ? manager.getRepository(LearningRecordEntity)
      : this.learningRepo;
    const studentRepo = manager
      ? manager.getRepository(StudentEntity)
      : this.studentRepo;

    const courses = await learningRepo.find({
      where: { studentId: student.studentId },
    });
    const graded = courses.filter(
      (c) =>
        c.status !== 'IN_PROGRESS' &&
        c.score !== null &&
        c.score !== undefined,
    );
    if (graded.length === 0) {
      student.gpa = 0;
      await studentRepo.save(student);
      return;
    }

    const totalCredits = graded.reduce((sum, c) => sum + c.credits, 0);
    if (totalCredits <= 0) {
      student.gpa = 0;
      await studentRepo.save(student);
      return;
    }

    const weightedSum = graded.reduce(
      (sum, c) => sum + ((c.score ?? 0) / 10) * 4 * c.credits,
      0,
    );
    student.gpa = Number((weightedSum / totalCredits).toFixed(2));
    await studentRepo.save(student);
  }

  async addLearningRecord(
    rawId: string,
    dto: CreateLearningRecordDto,
  ): Promise<LearningRecordEntity> {
    const student = await this.findOne(rawId);

    return this.dataSource.transaction(async (manager) => {
      const learningRepo = manager.getRepository(LearningRecordEntity);
      const existing = await learningRepo.findOne({
        where: {
          studentId: student.studentId,
          courseCode: dto.courseCode,
          semester: dto.semester,
        },
      });
      if (existing) {
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `Học phần ${dto.courseCode} trong học kỳ ${dto.semester} đã tồn tại.`,
        });
      }

      const hasScore = dto.score !== null && dto.score !== undefined;
      const status =
        dto.status ??
        (hasScore
          ? (dto.score ?? 0) >= 4
            ? 'PASSED'
            : 'FAILED'
          : 'IN_PROGRESS');

      const record = learningRepo.create({
        studentId: student.studentId,
        courseCode: dto.courseCode,
        courseName: dto.courseName,
        credits: dto.credits,
        semester: dto.semester,
        score: status === 'IN_PROGRESS' ? null : hasScore ? dto.score! : null,
        status,
      });

      const saved = await learningRepo.save(record);
      await this.recalculateGpa(student, manager);
      return saved;
    });
  }

  async updateLearningRecord(
    rawId: string,
    recordId: number,
    dto: UpdateLearningRecordDto,
  ): Promise<LearningRecordEntity> {
    const student = await this.findOne(rawId);

    return this.dataSource.transaction(async (manager) => {
      const learningRepo = manager.getRepository(LearningRecordEntity);
      const record = await learningRepo.findOne({
        where: { id: recordId, studentId: student.studentId },
      });
      if (!record) {
        throw new NotFoundException({
          statusCode: 404,
          error: 'Not Found',
          message: `Không tìm thấy học phần #${recordId} của sinh viên ${student.studentId}.`,
        });
      }

      if (dto.courseName !== undefined) record.courseName = dto.courseName;
      if (dto.credits !== undefined) record.credits = dto.credits;
      if (dto.semester !== undefined && dto.semester !== record.semester) {
        const duplicate = await learningRepo.findOne({
          where: {
            studentId: student.studentId,
            courseCode: record.courseCode,
            semester: dto.semester,
          },
        });
        if (duplicate && duplicate.id !== record.id) {
          throw new ConflictException({
            statusCode: 409,
            error: 'Conflict',
            message: `Học phần ${record.courseCode} trong học kỳ ${dto.semester} đã tồn tại.`,
          });
        }
        record.semester = dto.semester;
      }
      if (dto.score !== undefined) {
        record.score = dto.score;
        record.status =
          dto.status ??
          (dto.score !== null
            ? dto.score >= 4
              ? 'PASSED'
              : 'FAILED'
            : 'IN_PROGRESS');
      } else if (dto.status !== undefined) {
        record.status = dto.status;
        if (dto.status === 'IN_PROGRESS') {
          record.score = null;
        }
      }

      const saved = await learningRepo.save(record);
      await this.recalculateGpa(student, manager);
      return saved;
    });
  }

  async deleteLearningRecord(
    rawId: string,
    recordId: number,
  ): Promise<{ deleted: true; id: number }> {
    const student = await this.findOne(rawId);

    return this.dataSource.transaction(async (manager) => {
      const learningRepo = manager.getRepository(LearningRecordEntity);
      const record = await learningRepo.findOne({
        where: { id: recordId, studentId: student.studentId },
      });
      if (!record) {
        throw new NotFoundException({
          statusCode: 404,
          error: 'Not Found',
          message: `Không tìm thấy học phần #${recordId} của sinh viên ${student.studentId}.`,
        });
      }
      await learningRepo.remove(record);
      await this.recalculateGpa(student, manager);
      return { deleted: true, id: recordId };
    });
  }

  async updateAvatar(
    rawId: string,
    avatarUrl: string | null,
  ): Promise<StudentEntity> {
    const student = await this.findOne(rawId);
    if (
      avatarUrl !== null &&
      typeof avatarUrl === 'string' &&
      avatarUrl.length > 0 &&
      !avatarUrl.startsWith('data:image/') &&
      !avatarUrl.startsWith('http://') &&
      !avatarUrl.startsWith('https://')
    ) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Định dạng ảnh đại diện không hợp lệ.',
      });
    }
    student.avatarUrl = avatarUrl && avatarUrl.trim() ? avatarUrl.trim() : null;
    return this.studentRepo.save(student);
  }
}
