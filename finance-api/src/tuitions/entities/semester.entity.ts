import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('semesters')
export class SemesterEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  name!: string;

  @Column({ type: 'varchar', length: 20 })
  academicYear!: string;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  isActive!: number;
}
