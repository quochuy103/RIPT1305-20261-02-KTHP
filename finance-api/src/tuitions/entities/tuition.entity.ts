import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

export type TuitionStatus = 'PAID' | 'PARTIAL' | 'UNPAID';

@Entity('tuition_items')
export class TuitionEntity {
  @PrimaryColumn({ type: 'varchar', length: 32 })
  feeId!: string;

  @Index('idx_tuitions_studentId')
  @Column({ type: 'varchar', length: 16 })
  studentId!: string;

  @Column({ type: 'varchar', length: 50 })
  semester!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'int' })
  amount!: number;

  @Column({ type: 'int', default: 0 })
  paidAmount!: number;

  @Column({ type: 'varchar', length: 20 })
  dueDate!: string;

  @Column({ type: 'varchar', length: 16 })
  status!: TuitionStatus;
}
