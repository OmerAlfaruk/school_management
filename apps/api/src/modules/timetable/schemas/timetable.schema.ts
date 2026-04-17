import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TimetableDocument = Timetable & Document;

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

@Schema({ timestamps: true })
export class Timetable {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Class' })
  classId: Types.ObjectId;

  @Prop({ required: true })
  academicYear: string;

  @Prop({
    type: [{
      day: { type: String, enum: DAYS },
      period: Number,
      startTime: String,
      endTime: String,
      subjectId: { type: Types.ObjectId, ref: 'Subject' },
      teacherId: { type: Types.ObjectId, ref: 'Teacher' },
    }],
    default: [],
    _id: false,
  })
  slots: Array<{
    day: string;
    period: number;
    startTime: string;
    endTime: string;
    subjectId: Types.ObjectId;
    teacherId: Types.ObjectId;
  }>;
}

export const TimetableSchema = SchemaFactory.createForClass(Timetable);
TimetableSchema.index({ branchId: 1, classId: 1, academicYear: 1 }, { unique: true });
