import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type CourseStatus = 'PASSED' | 'IN_PROGRESS' | 'FAILED';

@Entity('learning_records')
export class LearningRecordEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index('idx_learning_studentId')
  @Column({ type: 'varchar', length: 16 })
  studentId!: string;

  @Column({ type: 'varchar', length: 20 })
  courseCode!: string;

  @Column({ type: 'varchar', length: 150 })
  courseName!: string;

  @Column({ type: 'int' })
  credits!: number;

  @Column({ type: 'varchar', length: 40 })
  semester!: string;

  @Column({ type: 'float', nullable: true })
  score!: number | null;

  @Column({ type: 'varchar', length: 20, default: 'IN_PROGRESS' })
  status!: CourseStatus;
}
