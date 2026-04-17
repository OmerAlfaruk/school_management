import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Timetable, TimetableDocument } from './schemas/timetable.schema';

interface TimetableSlot {
  day: string;
  period: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
}

@Injectable()
export class TimetableService {
  constructor(@InjectModel(Timetable.name) private model: Model<TimetableDocument>) {}

  private detectConflicts(slots: TimetableSlot[]): string[] {
    const conflicts: string[] = [];
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const a = slots[i];
        const b = slots[j];
        if (a.day === b.day && a.teacherId === b.teacherId) {
          const aStart = a.startTime, aEnd = a.endTime;
          const bStart = b.startTime, bEnd = b.endTime;
          if (aStart < bEnd && bStart < aEnd) {
            conflicts.push(`Teacher ${a.teacherId} has conflict on ${a.day} between ${aStart}-${aEnd} and ${bStart}-${bEnd}`);
          }
        }
      }
    }
    return conflicts;
  }

  async validate(slots: TimetableSlot[]) {
    const conflicts = this.detectConflicts(slots);
    return { valid: conflicts.length === 0, conflicts };
  }

  async create(dto: { branchId: string; classId: string; academicYear: string; slots: TimetableSlot[] }) {
    const conflicts = this.detectConflicts(dto.slots);
    if (conflicts.length > 0) throw new ConflictException({ message: 'Timetable conflicts detected', conflicts });
    return this.model.create(dto);
  }

  async findByClass(classId: string, academicYear: string) {
    const tt = await this.model.findOne({ classId, academicYear })
      .populate('slots.subjectId', 'name code')
      .populate('slots.teacherId', 'employeeId userId')
      .lean();
    if (!tt) throw new NotFoundException('Timetable not found');
    return tt;
  }

  async findByTeacher(teacherId: string) {
    return this.model.find({ 'slots.teacherId': teacherId })
      .populate('classId', 'name section')
      .lean();
  }

  async update(id: string, slots: TimetableSlot[]) {
    const conflicts = this.detectConflicts(slots);
    if (conflicts.length > 0) throw new ConflictException({ message: 'Timetable conflicts detected', conflicts });
    const tt = await this.model.findByIdAndUpdate(id, { slots }, { new: true }).lean();
    if (!tt) throw new NotFoundException('Timetable not found');
    return tt;
  }
}
