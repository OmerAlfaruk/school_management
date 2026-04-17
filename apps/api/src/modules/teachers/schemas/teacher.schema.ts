import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TeacherDocument = Teacher & Document;

@Schema({ timestamps: true })
export class Teacher {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  employeeId: string;

  @Prop({ type: [{ degree: String, institution: String, year: Number }], default: [], _id: false })
  qualifications: Array<{ degree: string; institution: string; year?: number }>;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Subject' }], default: [] })
  subjectIds: Types.ObjectId[];

  @Prop({
    type: [{ classId: Types.ObjectId, subjectId: Types.ObjectId, academicYear: String }],
    default: [],
    _id: false,
  })
  classAssignments: Array<{ classId: Types.ObjectId; subjectId: Types.ObjectId; academicYear: string }>;

  @Prop({ type: { amount: Number, currency: String, frequency: String }, _id: false })
  salaryInfo?: { amount: number; currency: string; frequency: string };

  @Prop({ default: true })
  isActive: boolean;
}

export const TeacherSchema = SchemaFactory.createForClass(Teacher);
TeacherSchema.index({ branchId: 1 });
TeacherSchema.index({ employeeId: 1 }, { unique: true });
