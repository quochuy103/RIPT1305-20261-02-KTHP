import { Column, Entity, PrimaryColumn } from 'typeorm';

export type AcademicStatus = 'ACTIVE' | 'RESERVED' | 'GRADUATED';

@Entity('students')
export class StudentEntity {
  @PrimaryColumn({ type: 'varchar', length: 16 })
  studentId!: string;

  @Column({ type: 'varchar', length: 120 })
  fullName!: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 120 })
  major!: string;

  @Column({ type: 'varchar', length: 40, default: '' })
  className!: string;

  @Column({ type: 'varchar', length: 20 })
  cohort!: string;

  @Column({ type: 'float' })
  gpa!: number;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  academicStatus!: AcademicStatus;

  @Column({ type: 'mediumtext', nullable: true })
  avatarUrl?: string | null;
}
