import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ClassDocument = SchoolClass & Document;

@Schema({ timestamps: true })
export class SchoolClass {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  section: string;

  @Prop({ required: true })
  academicYear: string;

  @Prop({ type: Types.ObjectId, ref: 'Teacher' })
  classTeacherId?: Types.ObjectId;

  @Prop({ default: 40 })
  capacity: number;

  @Prop({ default: 0 })
  currentEnrollment: number;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Subject' }], default: [] })
  subjectIds: Types.ObjectId[];

  @Prop({ default: true })
  isActive: boolean;
}

export const ClassSchema = SchemaFactory.createForClass(SchoolClass);
ClassSchema.index({ branchId: 1, name: 1, section: 1, academicYear: 1 }, { unique: true });
