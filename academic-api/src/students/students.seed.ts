import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LearningRecordEntity } from './entities/learning-record.entity';
import { StudentEntity } from './entities/student.entity';

const MOCK_STUDENTS: StudentEntity[] = [
  {
    studentId: 'SV001',
    fullName: 'Nguyễn Văn An',
    email: 'an.n.v.sv001@ptit.stu.edu.vn',
    major: 'Kỹ thuật phần mềm',
    className: 'D22CQCN01-B',
    cohort: 'K18',
    gpa: 3.4,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV002',
    fullName: 'Trần Thị Bình',
    email: 'binh.t.t.sv002@ptit.stu.edu.vn',
    major: 'Hệ thống thông tin',
    className: 'D22CQHT01-B',
    cohort: 'K18',
    gpa: 3.55,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV003',
    fullName: 'Lê Hoàng Cường',
    email: 'cuong.l.h.sv003@ptit.stu.edu.vn',
    major: 'An toàn thông tin',
    className: 'D21CQAT01-B',
    cohort: 'K17',
    gpa: 2.7,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV004',
    fullName: 'Phạm Minh Dung',
    email: 'dung.p.m.sv004@ptit.stu.edu.vn',
    major: 'Kỹ thuật phần mềm',
    className: 'D23CQCN02-B',
    cohort: 'K19',
    gpa: 2.78,
    academicStatus: 'RESERVED',
  },
  {
    studentId: 'SV005',
    fullName: 'Hoàng Gia Huy',
    email: 'huy.h.g.sv005@ptit.stu.edu.vn',
    major: 'Khoa học dữ liệu',
    className: 'D20CQKH01-B',
    cohort: 'K16',
    gpa: 3.45,
    academicStatus: 'GRADUATED',
  },
  {
    studentId: 'SV006',
    fullName: 'Vũ Thị Lan',
    email: 'lan.v.t.sv006@ptit.stu.edu.vn',
    major: 'Công nghệ đa phương tiện',
    className: 'D22CQPT01-B',
    cohort: 'K18',
    gpa: 3.3,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV007',
    fullName: 'Đặng Quốc Bảo',
    email: 'bao.d.q.sv007@ptit.stu.edu.vn',
    major: 'Khoa học máy tính',
    className: 'D22CQKH02-B',
    cohort: 'K18',
    gpa: 3.1,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV008',
    fullName: 'Bùi Ngọc Mai',
    email: 'mai.b.n.sv008@ptit.stu.edu.vn',
    major: 'Hệ thống thông tin',
    className: 'D23CQHT02-B',
    cohort: 'K19',
    gpa: 3.6,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV009',
    fullName: 'Ngô Đức Thịnh',
    email: 'thinh.n.d.sv009@ptit.stu.edu.vn',
    major: 'An toàn thông tin',
    className: 'D21CQAT02-B',
    cohort: 'K17',
    gpa: 2.65,
    academicStatus: 'ACTIVE',
  },
  {
    studentId: 'SV010',
    fullName: 'Đinh Thảo Vy',
    email: 'vy.d.t.sv010@ptit.stu.edu.vn',
    major: 'Kỹ thuật phần mềm',
    className: 'D23CQCN03-B',
    cohort: 'K19',
    gpa: 3.5,
    academicStatus: 'ACTIVE',
  },
];

const MOCK_LEARNING_RECORDS: Array<Omit<LearningRecordEntity, 'id'>> = [
  { studentId: 'SV001', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },
  { studentId: 'SV001', courseCode: 'INT1340', courseName: 'Nhập môn Công nghệ phần mềm', credits: 3, semester: 'HK2 2024-2025', score: 8.7, status: 'PASSED' },
  { studentId: 'SV001', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 8.4, status: 'PASSED' },
  { studentId: 'SV001', courseCode: 'INT1306', courseName: 'Cấu trúc dữ liệu và giải thuật', credits: 3, semester: 'HK1 2024-2025', score: 8.1, status: 'PASSED' },
  { studentId: 'SV001', courseCode: 'INT1332', courseName: 'Lập trình hướng đối tượng', credits: 3, semester: 'HK2 2024-2025', score: 8.8, status: 'PASSED' },

  { studentId: 'SV002', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },
  { studentId: 'SV002', courseCode: 'INT1414', courseName: 'Phân tích thiết kế hệ thống thông tin', credits: 3, semester: 'HK2 2024-2025', score: 9.1, status: 'PASSED' },
  { studentId: 'SV002', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 8.8, status: 'PASSED' },
  { studentId: 'SV002', courseCode: 'INT1341', courseName: 'Nhập môn trí tuệ nhân tạo', credits: 3, semester: 'HK2 2024-2025', score: 8.6, status: 'PASSED' },
  { studentId: 'SV002', courseCode: 'INT1336', courseName: 'Mạng máy tính', credits: 3, semester: 'HK1 2024-2025', score: 9.0, status: 'PASSED' },

  { studentId: 'SV003', courseCode: 'SEC1301', courseName: 'An toàn mạng máy tính', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },
  { studentId: 'SV003', courseCode: 'SEC1305', courseName: 'Mật mã học cơ sở', credits: 3, semester: 'HK2 2024-2025', score: 7.9, status: 'PASSED' },
  { studentId: 'SV003', courseCode: 'INT1336', courseName: 'Mạng máy tính', credits: 3, semester: 'HK1 2024-2025', score: 8.2, status: 'PASSED' },
  { studentId: 'SV003', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 7.4, status: 'PASSED' },
  { studentId: 'SV003', courseCode: 'INT1306', courseName: 'Cấu trúc dữ liệu và giải thuật', credits: 3, semester: 'HK2 2024-2025', score: 3.5, status: 'FAILED' },

  { studentId: 'SV004', courseCode: 'INT1306', courseName: 'Cấu trúc dữ liệu và giải thuật', credits: 3, semester: 'HK2 2024-2025', score: 7.5, status: 'PASSED' },
  { studentId: 'SV004', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 7.1, status: 'PASSED' },
  { studentId: 'SV004', courseCode: 'INT1332', courseName: 'Lập trình hướng đối tượng', credits: 3, semester: 'HK2 2024-2025', score: 6.8, status: 'PASSED' },
  { studentId: 'SV004', courseCode: 'BAS1201', courseName: 'Toán rời rạc 1', credits: 3, semester: 'HK1 2024-2025', score: 6.4, status: 'PASSED' },
  { studentId: 'SV004', courseCode: 'INT1340', courseName: 'Nhập môn Công nghệ phần mềm', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },

  { studentId: 'SV005', courseCode: 'DAT1402', courseName: 'Học máy ứng dụng', credits: 4, semester: 'HK2 2024-2025', score: 8.9, status: 'PASSED' },
  { studentId: 'SV005', courseCode: 'DAT1401', courseName: 'Khai phá dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 8.6, status: 'PASSED' },
  { studentId: 'SV005', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 8.4, status: 'PASSED' },
  { studentId: 'SV005', courseCode: 'DAT1405', courseName: 'Xử lý dữ liệu lớn', credits: 3, semester: 'HK2 2024-2025', score: 8.7, status: 'PASSED' },
  { studentId: 'SV005', courseCode: 'INT1341', courseName: 'Nhập môn trí tuệ nhân tạo', credits: 3, semester: 'HK1 2024-2025', score: 8.5, status: 'PASSED' },

  { studentId: 'SV006', courseCode: 'MUL1301', courseName: 'Thiết kế đồ họa cơ bản', credits: 3, semester: 'HK1 2024-2025', score: 8.5, status: 'PASSED' },
  { studentId: 'SV006', courseCode: 'MUL1305', courseName: 'Xử lý ảnh số', credits: 3, semester: 'HK2 2024-2025', score: 8.1, status: 'PASSED' },
  { studentId: 'SV006', courseCode: 'INT1332', courseName: 'Lập trình hướng đối tượng', credits: 3, semester: 'HK1 2024-2025', score: 8.0, status: 'PASSED' },
  { studentId: 'SV006', courseCode: 'MUL1310', courseName: 'Thiết kế tương tác người máy', credits: 3, semester: 'HK2 2024-2025', score: 8.4, status: 'PASSED' },
  { studentId: 'SV006', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },

  { studentId: 'SV007', courseCode: 'INT1306', courseName: 'Cấu trúc dữ liệu và giải thuật', credits: 3, semester: 'HK1 2024-2025', score: 8.3, status: 'PASSED' },
  { studentId: 'SV007', courseCode: 'INT1341', courseName: 'Nhập môn trí tuệ nhân tạo', credits: 3, semester: 'HK2 2024-2025', score: 7.9, status: 'PASSED' },
  { studentId: 'SV007', courseCode: 'INT1336', courseName: 'Mạng máy tính', credits: 3, semester: 'HK1 2024-2025', score: 7.5, status: 'PASSED' },
  { studentId: 'SV007', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK2 2024-2025', score: 7.3, status: 'PASSED' },
  { studentId: 'SV007', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },

  { studentId: 'SV008', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK1 2024-2025', score: 9.2, status: 'PASSED' },
  { studentId: 'SV008', courseCode: 'INT1414', courseName: 'Phân tích thiết kế hệ thống thông tin', credits: 3, semester: 'HK2 2024-2025', score: 8.9, status: 'PASSED' },
  { studentId: 'SV008', courseCode: 'INT1332', courseName: 'Lập trình hướng đối tượng', credits: 3, semester: 'HK1 2024-2025', score: 8.8, status: 'PASSED' },
  { studentId: 'SV008', courseCode: 'INT1340', courseName: 'Nhập môn Công nghệ phần mềm', credits: 3, semester: 'HK2 2024-2025', score: 9.1, status: 'PASSED' },
  { studentId: 'SV008', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },

  { studentId: 'SV009', courseCode: 'SEC1305', courseName: 'Mật mã học cơ sở', credits: 3, semester: 'HK1 2024-2025', score: 7.2, status: 'PASSED' },
  { studentId: 'SV009', courseCode: 'INT1336', courseName: 'Mạng máy tính', credits: 3, semester: 'HK1 2024-2025', score: 7.8, status: 'PASSED' },
  { studentId: 'SV009', courseCode: 'SEC1301', courseName: 'An toàn mạng máy tính', credits: 3, semester: 'HK2 2024-2025', score: 7.5, status: 'PASSED' },
  { studentId: 'SV009', courseCode: 'INT1306', courseName: 'Cấu trúc dữ liệu và giải thuật', credits: 3, semester: 'HK2 2024-2025', score: 3.2, status: 'FAILED' },
  { studentId: 'SV009', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },

  { studentId: 'SV010', courseCode: 'INT1340', courseName: 'Nhập môn Công nghệ phần mềm', credits: 3, semester: 'HK1 2024-2025', score: 8.8, status: 'PASSED' },
  { studentId: 'SV010', courseCode: 'INT1332', courseName: 'Lập trình hướng đối tượng', credits: 3, semester: 'HK1 2024-2025', score: 8.6, status: 'PASSED' },
  { studentId: 'SV010', courseCode: 'INT1319', courseName: 'Cơ sở dữ liệu', credits: 3, semester: 'HK2 2024-2025', score: 8.9, status: 'PASSED' },
  { studentId: 'SV010', courseCode: 'INT1306', courseName: 'Cấu trúc dữ liệu và giải thuật', credits: 3, semester: 'HK2 2024-2025', score: 8.7, status: 'PASSED' },
  { studentId: 'SV010', courseCode: 'RIPT1305', courseName: 'Tích hợp hệ thống', credits: 3, semester: 'HK1 2025-2026', score: null, status: 'IN_PROGRESS' },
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
