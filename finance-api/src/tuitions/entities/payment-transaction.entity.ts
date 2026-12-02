import { Column, Entity, PrimaryColumn } from 'typeorm';

export type PaymentMethod = 'VIETQR' | 'VNPAY' | 'MOMO';
export type PaymentTxStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';

@Entity('payment_transactions')
export class PaymentTransactionEntity {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  transactionId!: string;

  @Column({ type: 'varchar', length: 16 })
  studentId!: string;

  @Column({ type: 'varchar', length: 32 })
  feeId!: string;

  @Column({ type: 'integer' })
  amount!: number;

  @Column({ type: 'varchar', length: 20, default: 'VIETQR' })
  method!: PaymentMethod;

  @Column({ type: 'varchar', length: 150 })
  transferContent!: string;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status!: PaymentTxStatus;

  @Column({ type: 'varchar', length: 40 })
  expiresAt!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  gatewayRef!: string | null;

  @Column({ type: 'varchar', length: 40 })
  createdAt!: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  completedAt!: string | null;
}
