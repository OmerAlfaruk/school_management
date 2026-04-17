import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

/* ===================== ENUMS ===================== */
export enum PaymentStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
}

export enum PaymentMethod {
  CASH = 'CASH',
  TELEBIRR = 'TELEBIRR',
  BANK = 'BANK',
}

/* ===================== TYPES ===================== */
export type FeeStructureDocument = FeeStructure & Document;
export type FeePaymentDocument = FeePayment & Document;

/* ===================== FEE STRUCTURE ===================== */
@Schema({ timestamps: true })
export class FeeStructure {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Class' })
  classId: Types.ObjectId;

  @Prop({ required: true })
  academicYear: string;

  @Prop({
    type: [
      {
        name: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
        dueDate: { type: Date, required: true },
      },
    ],
    required: true,
    _id: false,
  })
  categories: Array<{ name: string; amount: number; dueDate: Date }>;

  @Prop({ default: true })
  isActive: boolean;
}

export const FeeStructureSchema = SchemaFactory.createForClass(FeeStructure);
FeeStructureSchema.index(
  { branchId: 1, classId: 1, academicYear: 1 },
  { unique: true },
);

/* ===================== FEE PAYMENT ===================== */
@Schema({ timestamps: true })
export class FeePayment {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Student' })
  studentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'FeeStructure' })
  feeStructureId: Types.ObjectId;

  @Prop({ required: true })
  academicYear: string;

  /* -------- CATEGORY LEVEL TRACKING -------- */
  @Prop({
    type: [
      {
        name: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
        paidAmount: { type: Number, default: 0, min: 0 },
        dueDate: { type: Date, required: true },
        status: {
          type: String,
          enum: Object.values(PaymentStatus),
          default: PaymentStatus.PENDING,
        },
      },
    ],
    required: true,
    _id: false,
  })
  categories: Array<{
    name: string;
    amount: number;
    paidAmount: number;
    dueDate: Date;
    status: PaymentStatus;
  }>;

  /* -------- TOTALS -------- */
  @Prop({ required: true, min: 0 })
  totalAmount: number;

  @Prop({ default: 0, min: 0 })
  totalPaid: number;

  @Prop({ default: 0, min: 0 })
  discount: number;

  @Prop({
    type: [{ amount: Number, reason: String, appliedAt: Date }],
    default: [],
    _id: false,
  })
  fines: Array<{ amount: number; reason: string; appliedAt: Date }>;

  @Prop({
    required: true,
    enum: Object.values(PaymentStatus),
    default: PaymentStatus.PENDING,
  })
  status: PaymentStatus;

  /* -------- TRANSACTION HISTORY -------- */
  @Prop({
    type: [
      {
        amount: { type: Number, required: true },
        date: { type: Date, required: true },
        method: {
          type: String,
          enum: Object.values(PaymentMethod),
          required: true,
        },
        transactionId: { type: String },
      },
    ],
    _id: false,
    default: [],
  })
  transactions: Array<{
    amount: number;
    date: Date;
    method: PaymentMethod;
    transactionId?: string;
  }>;

  /* -------- RECEIPT -------- */
  @Prop({ required: true, unique: true })
  receiptNumber: string;

  @Prop()
  paidDate?: Date;

  @Prop()
  notes?: string;

  /* -------- META -------- */
  @Prop({ default: 'ETB' })
  currency: string;

  @Prop({ default: false })
  isDeleted: boolean;
}

export const FeePaymentSchema = SchemaFactory.createForClass(FeePayment);

/* ===================== INDEXES ===================== */
FeePaymentSchema.index({ studentId: 1, feeStructureId: 1 }, { unique: true });
FeePaymentSchema.index({ studentId: 1, status: 1 });
FeePaymentSchema.index({ feeStructureId: 1 });
FeePaymentSchema.index({ academicYear: 1 });
FeePaymentSchema.index({ 'categories.dueDate': 1, status: 1 });
