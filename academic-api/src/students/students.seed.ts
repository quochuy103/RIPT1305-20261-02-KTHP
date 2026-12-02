import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LearningRecordEntity } from './entities/learning-record.entity';
import { StudentEntity } from './entities/student.entity';

const MOCK_STUDENTS: StudentEntity[] = [
  {
    studentId: 'SV001',
    fullName: 'Nguyễn Văn An',
    email: 'an.nv@university.edu.vn',
    major: 'Kỹ thuật phần mềm',
    cohort: 'K18',
    gpa: 3.55,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV002',
    fullName: 'Trần Thị Bình',
    email: 'binh.tt@university.edu.vn',
    major: 'Hệ thống thông tin',
    cohort: 'K18',
    gpa: 3.82,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV003',
    fullName: 'Lê Hoàng Cường',
    email: 'cuong.lh@university.edu.vn',
    major: 'An toàn thông tin',
    cohort: 'K17',
    gpa: 3.15,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV004',
    fullName: 'Phạm Minh Dung',
    email: 'dung.pm@university.edu.vn',
    major: 'Kỹ thuật phần mềm',
    cohort: 'K19',
    gpa: 2.95,
    academicStatus: 'RESERVED',
  },
  {
    studentId: 'SV005',
    fullName: 'Hoàng Gia Huy',
    email: 'huy.hg@university.edu.vn',
    major: 'Khoa học dữ liệu',
    cohort: 'K16',
    gpa: 3.68,
    academicStatus: 'GRADUATED',
  },
];

const MOCK_LEARNING_RECORDS: Array<Omit<LearningRecordEntity, 'id'>> = [
  {
    studentId: 'SV001',
    courseCode: 'RIPT1305',
    courseName: 'Tích hợp hệ thống',
    credits: 3,
    semester: 'HK1 2025-2026',
    score: null,
    status: 'IN_PROGRESS',
  },
  {
    studentId: 'SV001',
    courseCode: 'INT1340',
    courseName: 'Nhập môn Công nghệ phần mềm',
    credits: 3,
    semester: 'HK2 2024-2025',
    score: 8.7,
    status: 'PASSED',
  },
  {
    studentId: 'SV001',
    courseCode: 'INT1319',
    courseName: 'Cơ sở dữ liệu',
    credits: 3,
    semester: 'HK1 2024-2025',
    score: 8.4,
    status: 'PASSED',
  },
  {
    studentId: 'SV002',
    courseCode: 'RIPT1305',
    courseName: 'Tích hợp hệ thống',
    credits: 3,
    semester: 'HK1 2025-2026',
    score: null,
    status: 'IN_PROGRESS',
  },
  {
    studentId: 'SV002',
    courseCode: 'INT1414',
    courseName: 'Phân tích thiết kế hệ thống thông tin',
    credits: 3,
    semester: 'HK2 2024-2025',
    score: 9.1,
    status: 'PASSED',
  },
  {
    studentId: 'SV003',
    courseCode: 'SEC1301',
    courseName: 'An toàn mạng máy tính',
    credits: 3,
    semester: 'HK1 2025-2026',
    score: null,
    status: 'IN_PROGRESS',
  },
  {
    studentId: 'SV004',
    courseCode: 'INT1306',
    courseName: 'Cấu trúc dữ liệu và giải thuật',
    credits: 3,
    semester: 'HK2 2024-2025',
    score: 7.5,
    status: 'PASSED',
  },
  {
    studentId: 'SV005',
    courseCode: 'DAT1402',
    courseName: 'Học máy ứng dụng',
    credits: 4,
    semester: 'HK2 2024-2025',
    score: 8.9,
    status: 'PASSED',
  },
];

@Injectable()
export class StudentsSeed implements OnModuleInit {
  constructor(
    @InjectRepository(StudentEntity)
    private readonly studentRepo: Repository<StudentEntity>,
    @InjectRepository(LearningRecordEntity)
    private readonly learningRepo: Repository<LearningRecordEntity>,
  ) {}

  async onModuleInit() {
    const count = await this.studentRepo.count();
    if (count === 0) {
      await this.studentRepo.save(MOCK_STUDENTS);
      console.log(`Seeded ${MOCK_STUDENTS.length} mock students into academic.db`);
    }

    const learningCount = await this.learningRepo.count();
    if (learningCount === 0) {
      await this.learningRepo.save(MOCK_LEARNING_RECORDS);
      console.log(
        `Seeded ${MOCK_LEARNING_RECORDS.length} mock learning records into academic.db`,
      );
    }
  }
}
