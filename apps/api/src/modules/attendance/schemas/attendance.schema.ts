import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AttendanceStatus } from '@sms/shared';

export type AttendanceDocument = Attendance & Document;

@Schema({ timestamps: true })
export class Attendance {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true })
  date: Date;

  @Prop({ required: true, enum: ['student', 'teacher'] })
  type: string;

  @Prop({ required: true, type: Types.ObjectId })
  entityId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Class' })
  classId?: Types.ObjectId;

  @Prop({ required: true, enum: Object.values(AttendanceStatus) })
  status: AttendanceStatus;

  @Prop({ type: Date })
  lateTimestamp?: Date;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  markedBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  correctedBy?: Types.ObjectId;

  @Prop()
  correctionReason?: string;
}

export const AttendanceSchema = SchemaFactory.createForClass(Attendance);
AttendanceSchema.index({ branchId: 1, date: 1, type: 1 });
AttendanceSchema.index({ entityId: 1, date: 1 });
AttendanceSchema.index({ classId: 1, date: 1 });
