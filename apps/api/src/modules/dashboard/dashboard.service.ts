import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Student } from '../students/schemas/student.schema';
import { Teacher } from '../teachers/schemas/teacher.schema';
import { FeePayment } from '../fees/schemas/fee.schema';
import { Attendance } from '../attendance/schemas/attendance.schema';
import { PaymentStatus, AttendanceStatus } from '@sms/shared';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Student.name) private studentModel: Model<Student>,
    @InjectModel(Teacher.name) private teacherModel: Model<Teacher>,
    @InjectModel(FeePayment.name) private paymentModel: Model<FeePayment>,
    @InjectModel(Attendance.name) private attendanceModel: Model<Attendance>,
  ) {}

  async getSummary(branchId?: string) {
    const branchFilter = branchId ? { branchId } : {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalStudents, totalTeachers, revenueResult, attendanceResult] = await Promise.all([
      this.studentModel.countDocuments({ ...branchFilter, status: 'active' }),
      this.teacherModel.countDocuments({ ...branchFilter, isActive: true }),
      this.paymentModel.aggregate([
        { $match: { status: PaymentStatus.PAID, paidDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } } },
        { $group: { _id: null, totalRevenue: { $sum: '$paidAmount' } } },
      ]),
      this.attendanceModel.aggregate([
        { $match: { ...branchFilter, date: { $gte: today }, type: 'student' } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const presentToday = (attendanceResult as Array<{ _id: string; count: number }>).find((r) => r._id === AttendanceStatus.PRESENT)?.count ?? 0;
    const totalToday = (attendanceResult as Array<{ count: number }>).reduce((sum, r) => sum + r.count, 0);

    return {
      totalStudents,
      totalTeachers,
      revenueThisMonth: revenueResult[0]?.totalRevenue ?? 0,
      attendanceRateToday: totalToday > 0 ? Math.round((presentToday / totalToday) * 100) : 0,
    };
  }

  async getAnalytics(branchId?: string) {
    const branchFilter = branchId ? { branchId } : {};

    const [studentsByBranch, unpaidFees, attendanceTrend] = await Promise.all([
      this.studentModel.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
        { $lookup: { from: 'branches', localField: '_id', foreignField: '_id', as: 'branch' } },
        { $unwind: { path: '$branch', preserveNullAndEmptyArrays: true } },
        { $project: { branchName: '$branch.name', count: 1 } },
      ]),
      this.paymentModel.aggregate([
        { $match: { status: { $in: [PaymentStatus.PENDING, PaymentStatus.OVERDUE] } } },
        { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: { $subtract: ['$amount', '$paidAmount'] } } } },
      ]),
      this.attendanceModel.aggregate([
        { $match: { ...branchFilter, type: 'student', date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
        { $group: { _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, status: '$status' }, count: { $sum: 1 } } },
        { $sort: { '_id.date': 1 } },
      ]),
    ]);

    return { studentsByBranch, unpaidFees, attendanceTrend };
  }
}
