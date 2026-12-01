import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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

@Injectable()
export class StudentsSeed implements OnModuleInit {
  constructor(
    @InjectRepository(StudentEntity)
    private readonly studentRepo: Repository<StudentEntity>,
  ) {}

  async onModuleInit() {
    const count = await this.studentRepo.count();
    if (count === 0) {
      await this.studentRepo.save(MOCK_STUDENTS);
      console.log(`Seeded ${MOCK_STUDENTS.length} mock students into academic.db`);
    }
  }
}
