import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { StudentStatus } from '@sms/shared';

export type StudentDocument = Student & Document;

@Schema({ timestamps: true })
export class Student {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  studentId: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Class' })
  classId: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Parent' }], default: [] })
  parentIds: Types.ObjectId[];

  @Prop({ type: Object, required: true })
  personalInfo: {
    firstName: string;
    lastName: string;
    dateOfBirth?: Date;
    gender?: string;
    profileImage?: string;
  };

  @Prop({
    type: [{ classId: Types.ObjectId, branchId: Types.ObjectId, fromDate: Date, toDate: Date, reason: String }],
    default: [],
    _id: false,
  })
  enrollmentHistory: Array<{
    classId: Types.ObjectId;
    branchId: Types.ObjectId;
    fromDate: Date;
    toDate?: Date;
    reason?: string;
  }>;

  @Prop({ enum: Object.values(StudentStatus), default: StudentStatus.ACTIVE })
  status: StudentStatus;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
StudentSchema.index({ branchId: 1 });
StudentSchema.index({ studentId: 1 }, { unique: true });
StudentSchema.index({ classId: 1 });
