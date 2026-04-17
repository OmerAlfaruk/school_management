import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  FeeStructure,
  FeeStructureDocument,
  FeePayment,
  FeePaymentDocument,
  PaymentStatus,
  PaymentMethod,
} from './schemas/fee.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';

/* ─── DTOs ─────────────────────────────────────────────────── */
export interface CreateFeeStructureDto {
  branchId: string;
  classId: string;
  academicYear: string;
  categories: Array<{ name: string; amount: number; dueDate: string }>;
}

export interface RecordPaymentDto {
  studentId: string;
  feeStructureId: string;
  categoryName: string;
  amount: number;
  method: PaymentMethod;
  transactionId?: string;
  notes?: string;
}

export interface ApplyDiscountDto {
  paymentId: string;
  discount: number;
  reason: string;
}

export interface ApplyFineDto {
  paymentId: string;
  amount: number;
  reason: string;
}

/* ─── Helpers ───────────────────────────────────────────────── */
function generateReceiptNumber(branchId: string): string {
  const prefix = branchId.toString().slice(-4).toUpperCase();
  const year = new Date().getFullYear();
  const seq = Date.now().toString().slice(-6);
  return `${prefix}-${year}-${seq}`;
}

function deriveOverallStatus(
  categories: Array<{ amount: number; paidAmount: number; status: PaymentStatus }>,
): PaymentStatus {
  const allPaid = categories.every((c) => c.status === PaymentStatus.PAID);
  if (allPaid) return PaymentStatus.PAID;
  const anyPaid = categories.some((c) => c.paidAmount > 0);
  if (anyPaid) return PaymentStatus.PARTIAL;
  const anyOverdue = categories.some((c) => c.status === PaymentStatus.OVERDUE);
  if (anyOverdue) return PaymentStatus.OVERDUE;
  return PaymentStatus.PENDING;
}

function deriveCategoryStatus(
  paidAmount: number,
  totalAmount: number,
  dueDate: Date,
): PaymentStatus {
  if (paidAmount >= totalAmount) return PaymentStatus.PAID;
  if (paidAmount > 0) return PaymentStatus.PARTIAL;
  if (new Date() > dueDate) return PaymentStatus.OVERDUE;
  return PaymentStatus.PENDING;
}

@Injectable()
export class FeesService {
  constructor(
    @InjectModel(FeeStructure.name) private structureModel: Model<FeeStructureDocument>,
    @InjectModel(FeePayment.name) private paymentModel: Model<FeePaymentDocument>,
  ) {}

  /* ─── FEE STRUCTURES ─────────────────────────────────────── */

  async createStructure(dto: CreateFeeStructureDto) {
    return this.structureModel.create({
      ...dto,
      categories: dto.categories.map((c) => ({ ...c, dueDate: new Date(c.dueDate) })),
    });
  }

  async findStructures(pagination: PaginationDto, branchId?: string) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isActive: true };
    if (branchId) filter['branchId'] = branchId;
    const [data, total] = await Promise.all([
      this.structureModel
        .find(filter)
        .populate('classId', 'name section')
        .populate('branchId', 'name')
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.structureModel.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOneStructure(id: string) {
    const structure = await this.structureModel
      .findById(id)
      .populate('classId branchId')
      .lean();
    if (!structure) throw new NotFoundException('Fee structure not found');
    return structure;
  }

  /* ─── INITIALIZE PAYMENT RECORD ─────────────────────────── */

  async initializePayment(studentId: string, feeStructureId: string) {
    const structure = await this.structureModel.findById(feeStructureId);
    if (!structure) throw new NotFoundException('Fee structure not found');

    const existing = await this.paymentModel.findOne({ studentId, feeStructureId });
    if (existing) return existing;

    const totalAmount = structure.categories.reduce((sum, c) => sum + c.amount, 0);

    return this.paymentModel.create({
      studentId,
      feeStructureId,
      academicYear: structure.academicYear,
      categories: structure.categories.map((c) => ({
        name: c.name,
        amount: c.amount,
        paidAmount: 0,
        dueDate: c.dueDate,
        status: new Date() > c.dueDate ? PaymentStatus.OVERDUE : PaymentStatus.PENDING,
      })),
      totalAmount,
      totalPaid: 0,
      discount: 0,
      fines: [],
      transactions: [],
      status: PaymentStatus.PENDING,
      receiptNumber: generateReceiptNumber(structure.branchId.toString()),
      currency: 'ETB',
    });
  }

  /* ─── RECORD PAYMENT ─────────────────────────────────────── */

  async recordPayment(dto: RecordPaymentDto): Promise<FeePaymentDocument> {
    const payment = await this.paymentModel.findOne({
      studentId: dto.studentId,
      feeStructureId: dto.feeStructureId,
    });

    if (!payment) {
      // Auto-initialize if not exists
      await this.initializePayment(dto.studentId, dto.feeStructureId);
      return this.recordPayment(dto);
    }

    const category = payment.categories.find((c) => c.name === dto.categoryName);
    if (!category) throw new BadRequestException(`Category "${dto.categoryName}" not found`);

    const remaining = category.amount - category.paidAmount;
    if (remaining <= 0) throw new BadRequestException(`Category "${dto.categoryName}" is already fully paid`);

    const payAmount = Math.min(dto.amount, remaining);
    category.paidAmount += payAmount;
    category.status = deriveCategoryStatus(category.paidAmount, category.amount, category.dueDate);

    payment.totalPaid += payAmount;
    payment.transactions.push({
      amount: payAmount,
      date: new Date(),
      method: dto.method,
      transactionId: dto.transactionId,
    });

    if (payment.totalPaid >= payment.totalAmount - payment.discount) {
      payment.paidDate = new Date();
    }

    payment.status = deriveOverallStatus(payment.categories);
    if (dto.notes) payment.notes = dto.notes;

    await payment.save();
    return payment;
  }

  /* ─── APPLY DISCOUNT ─────────────────────────────────────── */

  async applyDiscount(dto: ApplyDiscountDto) {
    const payment = await this.paymentModel.findById(dto.paymentId);
    if (!payment) throw new NotFoundException('Payment record not found');

    payment.discount = dto.discount;
    const netDue = payment.totalAmount - dto.discount + payment.fines.reduce((s, f) => s + f.amount, 0);
    if (payment.totalPaid >= netDue) {
      payment.status = PaymentStatus.PAID;
      payment.paidDate = new Date();
    } else {
      payment.status = deriveOverallStatus(payment.categories);
    }

    await payment.save();
    return { message: `Discount of ${dto.discount} applied`, payment };
  }

  /* ─── APPLY FINE ─────────────────────────────────────────── */

  async applyFine(dto: ApplyFineDto) {
    const payment = await this.paymentModel.findById(dto.paymentId);
    if (!payment) throw new NotFoundException('Payment record not found');

    payment.fines.push({ amount: dto.amount, reason: dto.reason, appliedAt: new Date() });
    payment.status = deriveOverallStatus(payment.categories);
    await payment.save();
    return { message: `Fine of ${dto.amount} applied`, payment };
  }

  /* ─── AUTO APPLY OVERDUE FINES ───────────────────────────── */

  async applyOverdueFines(fineRatePercent = 2) {
    const now = new Date();
    const overduePayments = await this.paymentModel.find({
      status: { $in: [PaymentStatus.PENDING, PaymentStatus.PARTIAL, PaymentStatus.OVERDUE] },
    });

    let updated = 0;
    for (const payment of overduePayments) {
      let changed = false;
      for (const cat of payment.categories) {
        if (cat.status !== PaymentStatus.PAID && now > cat.dueDate) {
          const monthsLate = Math.ceil(
            (now.getTime() - cat.dueDate.getTime()) / (1000 * 60 * 60 * 24 * 30),
          );
          const fineAmount = cat.amount * (fineRatePercent / 100) * monthsLate;
          const alreadyFined = payment.fines.some(
            (f) => f.reason.includes(cat.name) && f.reason.includes('overdue'),
          );
          if (!alreadyFined && fineAmount > 0) {
            payment.fines.push({
              amount: fineAmount,
              reason: `Auto overdue fine for ${cat.name}`,
              appliedAt: now,
            });
            cat.status = PaymentStatus.OVERDUE;
            changed = true;
          }
        }
      }
      if (changed) {
        payment.status = deriveOverallStatus(payment.categories);
        await payment.save();
        updated++;
      }
    }
    return { message: `Overdue fines applied to ${updated} payment records` };
  }

  /* ─── STUDENT PAYMENTS ───────────────────────────────────── */

  async getStudentPayments(studentId: string, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.paymentModel
        .find({ studentId, isDeleted: false })
        .populate('feeStructureId', 'academicYear')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.paymentModel.countDocuments({ studentId, isDeleted: false }),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  /* ─── FINANCIAL REPORT ───────────────────────────────────── */

  async getReport(branchId?: string) {
    const branchFilter = branchId
      ? { branchId: new Types.ObjectId(branchId) }
      : {};

    const structureIds = branchId
      ? (await this.structureModel.find(branchFilter).select('_id').lean()).map((s) => s._id)
      : null;

    const paymentMatch: Record<string, unknown> = { isDeleted: false };
    if (structureIds) paymentMatch['feeStructureId'] = { $in: structureIds };

    const [revenue, statusBreakdown, unpaidStudents, monthlyTrend] = await Promise.all([
      // Total collected
      this.paymentModel.aggregate([
        { $match: paymentMatch },
        { $group: { _id: null, totalRevenue: { $sum: '$totalPaid' }, count: { $sum: 1 } } },
      ]),
      // Breakdown by status
      this.paymentModel.aggregate([
        { $match: paymentMatch },
        { $group: { _id: '$status', count: { $sum: 1 }, totalDue: { $sum: '$totalAmount' }, totalPaid: { $sum: '$totalPaid' } } },
      ]),
      // Unpaid students count
      this.paymentModel.aggregate([
        { $match: { ...paymentMatch, status: { $in: [PaymentStatus.PENDING, PaymentStatus.OVERDUE] } } },
        { $group: { _id: '$studentId' } },
        { $count: 'unpaidStudents' },
      ]),
      // Monthly revenue trend (last 6 months)
      this.paymentModel.aggregate([
        { $match: { ...paymentMatch, paidDate: { $exists: true } } },
        { $unwind: '$transactions' },
        {
          $group: {
            _id: { year: { $year: '$transactions.date' }, month: { $month: '$transactions.date' } },
            revenue: { $sum: '$transactions.amount' },
          },
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 6 },
      ]),
    ]);

    return {
      revenue: revenue[0] ?? { totalRevenue: 0, count: 0 },
      statusBreakdown,
      unpaidStudents: unpaidStudents[0]?.unpaidStudents ?? 0,
      monthlyTrend: monthlyTrend.reverse(),
    };
  }
}
