import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Attendance, AttendanceDocument } from './schemas/attendance.schema';
import { BulkAttendanceDto, CorrectAttendanceDto, AttendanceReportDto } from './dto/attendance.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class AttendanceService {
  constructor(@InjectModel(Attendance.name) private model: Model<AttendanceDocument>) {}

  async markBulk(dto: BulkAttendanceDto, user: JwtPayload) {
    const records = dto.entries.map((entry) => ({
      branchId: dto.branchId,
      classId: dto.classId,
      date: new Date(dto.date),
      type: dto.type,
      entityId: entry.entityId,
      status: entry.status,
      lateTimestamp: entry.lateTimestamp ? new Date(entry.lateTimestamp) : undefined,
      markedBy: user.sub,
    }));

    // Upsert each record
    const ops = records.map((r) => ({
      updateOne: {
        filter: { entityId: r.entityId, date: r.date, type: r.type },
        update: { $set: r },
        upsert: true,
      },
    }));
    await this.model.bulkWrite(ops as Parameters<typeof this.model.bulkWrite>[0]);
    return { message: `${records.length} attendance records saved` };
  }

  async correct(id: string, dto: CorrectAttendanceDto, user: JwtPayload) {
    const record = await this.model.findByIdAndUpdate(
      id,
      { status: dto.status, correctionReason: dto.correctionReason, correctedBy: user.sub },
      { new: true },
    ).lean();
    if (!record) throw new NotFoundException('Attendance record not found');
    return record;
  }

  async getReport(dto: AttendanceReportDto) {
    const match: Record<string, unknown> = {
      date: { $gte: new Date(dto.fromDate), $lte: new Date(dto.toDate) },
    };
    if (dto.branchId) match['branchId'] = dto.branchId;
    if (dto.classId) match['classId'] = dto.classId;
    if (dto.entityId) match['entityId'] = dto.entityId;

    const report = await this.model.aggregate<{
      _id: string;
      statusCounts: Array<{ status: string; count: number }>;
      total: number;
      presentCount: number;
      attendancePercentage: number;
    }>([
      { $match: match },
      {
        $group: {
          _id: { entityId: '$entityId', status: '$status' },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.entityId',
          statusCounts: { $push: { status: '$_id.status', count: '$count' } },
          total: { $sum: '$count' },
        },
      },
      {
        $addFields: {
          presentCount: {
            $sum: {
              $map: {
                input: { $filter: { input: '$statusCounts', cond: { $eq: ['$$this.status', 'present'] } } },
                in: '$$this.count',
              },
            },
          },
        },
      },
      {
        $addFields: {
          attendancePercentage: {
            $multiply: [{ $divide: ['$presentCount', '$total'] }, 100],
          },
        },
      },
    ]);

    return report;
  }
}
