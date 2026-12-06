import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Not, Repository } from 'typeorm';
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

  private async assertSingleInProgressSemester(
    learningRepo: Repository<LearningRecordEntity>,
    studentId: string,
    semester: string,
    excludeRecordId?: number,
  ): Promise<void> {
    const other = await learningRepo.findOne({
      where: {
        studentId,
        status: 'IN_PROGRESS',
        semester: Not(semester),
        ...(excludeRecordId !== undefined ? { id: Not(excludeRecordId) } : {}),
      },
    });
    if (other) {
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `Sinh viên ${studentId} đang có học phần ở trạng thái "Đang học" tại học kỳ ${other.semester}. Không thể có trạng thái "Đang học" ở 2 học kỳ cùng lúc.`,
      });
    }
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
      let status: 'PASSED' | 'IN_PROGRESS' | 'FAILED';
      let score: number | null;
      if (dto.status === 'IN_PROGRESS') {
        status = 'IN_PROGRESS';
        score = null;
      } else if (hasScore) {
        score = dto.score!;
        status = score >= 4 ? 'PASSED' : 'FAILED';
      } else {
        if (dto.status === 'PASSED' || dto.status === 'FAILED') {
          throw new BadRequestException(
            'Phải nhập điểm trước khi đặt trạng thái Hoàn thành hoặc Trượt môn.',
          );
        }
        status = 'IN_PROGRESS';
        score = null;
      }

      if (status === 'IN_PROGRESS') {
        await this.assertSingleInProgressSemester(
          learningRepo,
          student.studentId,
          dto.semester,
        );
      }

      const record = learningRepo.create({
        studentId: student.studentId,
        courseCode: dto.courseCode,
        courseName: dto.courseName,
        credits: dto.credits,
        semester: dto.semester,
        score,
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
      if (dto.status === 'IN_PROGRESS') {
        record.status = 'IN_PROGRESS';
        record.score = null;
      } else if (dto.score !== undefined) {
        record.score = dto.score;
        if (dto.score !== null) {
          record.status = dto.score >= 4 ? 'PASSED' : 'FAILED';
        } else {
          if (dto.status === 'PASSED' || dto.status === 'FAILED') {
            throw new BadRequestException(
              'Phải nhập điểm trước khi đặt trạng thái Hoàn thành hoặc Trượt môn.',
            );
          }
          record.status = 'IN_PROGRESS';
        }
      } else if (dto.status !== undefined) {
        if (record.score === null) {
          throw new BadRequestException(
            'Phải nhập điểm trước khi đặt trạng thái Hoàn thành hoặc Trượt môn.',
          );
        }
        record.status = record.score >= 4 ? 'PASSED' : 'FAILED';
      }

      if (record.status === 'IN_PROGRESS') {
        await this.assertSingleInProgressSemester(
          learningRepo,
          student.studentId,
          record.semester,
          record.id,
        );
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
    const trimmed = typeof avatarUrl === 'string' ? avatarUrl.trim() : null;
    if (
      trimmed &&
      !trimmed.startsWith('data:image/') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('https://')
    ) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Định dạng ảnh đại diện không hợp lệ.',
      });
    }
    student.avatarUrl = trimmed || null;
    return this.studentRepo.save(student);
  }

  async remove(rawId: string): Promise<{ deleted: true; studentId: string }> {
    const student = await this.findOne(rawId);
    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(LearningRecordEntity)
        .delete({ studentId: student.studentId });
      await manager
        .getRepository(StudentEntity)
        .delete({ studentId: student.studentId });
    });
    return { deleted: true, studentId: student.studentId };
  }
}
