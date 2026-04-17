import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AssessmentType, ExamType, AssessmentStatus, SubmissionStatus } from '@sms/shared';

export type AssessmentDocument = Assessment & Document;
export type SubmissionDocument = Submission & Document;
export type GradeConfigDocument = GradeConfig & Document;

/* ─── Grade Config ───────────────────────────────────────────── */
@Schema({ timestamps: true })
export class GradeConfig {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true })
  academicYear: string;

  // Weight of each type toward the subject score out of 100
  @Prop({
    type: { exam: Number, assignment: Number, quiz: Number },
    default: { exam: 60, assignment: 25, quiz: 15 },
    _id: false,
  })
  weights: { exam: number; assignment: number; quiz: number };

  // Passing score (out of 100)
  @Prop({ default: 50 })
  passingScore: number;
}

export const GradeConfigSchema = SchemaFactory.createForClass(GradeConfig);
GradeConfigSchema.index({ branchId: 1, academicYear: 1 }, { unique: true });

/* ─── Assessment ─────────────────────────────────────────────── */
@Schema({ timestamps: true })
export class Assessment {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Class' })
  classId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Subject' })
  subjectId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Teacher' })
  createdBy: Types.ObjectId;

  @Prop({ required: true, enum: Object.values(AssessmentType) })
  type: AssessmentType;

  // Only relevant when type === 'exam'
  @Prop({ type: String, enum: Object.values(ExamType) })
  examType?: ExamType;

  @Prop({ required: true })
  title: string;

  @Prop()
  description?: string;

  @Prop({ required: true })
  term: string;

  @Prop({ required: true })
  academicYear: string;

  @Prop({ required: true })
  dueDate: Date;

  @Prop({ required: true, min: 1 })
  maxMarks: number;

  @Prop({ required: true, min: 0 })
  passingMarks: number;

  @Prop({ enum: Object.values(AssessmentStatus), default: AssessmentStatus.DRAFT })
  status: AssessmentStatus;

  @Prop({ default: false })
  isDeleted: boolean;
}

export const AssessmentSchema = SchemaFactory.createForClass(Assessment);
AssessmentSchema.index({ branchId: 1, classId: 1, subjectId: 1, term: 1, academicYear: 1 });
AssessmentSchema.index({ classId: 1, type: 1, academicYear: 1 });

/* ─── Submission ─────────────────────────────────────────────── */
@Schema({ timestamps: true })
export class Submission {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Assessment' })
  assessmentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Student' })
  studentId: Types.ObjectId;

  @Prop({ enum: Object.values(SubmissionStatus), default: SubmissionStatus.PENDING })
  status: SubmissionStatus;

  @Prop({ type: Date })
  submittedAt?: Date;

  // Raw marks out of assessment.maxMarks
  @Prop({ type: Number, min: 0 })
  marksObtained?: number;

  // Normalized score out of 100 (marksObtained / maxMarks * 100)
  @Prop({ type: Number, min: 0, max: 100 })
  scoreOutOf100?: number;

  @Prop()
  feedback?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  gradedBy?: Types.ObjectId;

  @Prop({ type: Date })
  gradedAt?: Date;
}

export const SubmissionSchema = SchemaFactory.createForClass(Submission);
SubmissionSchema.index({ assessmentId: 1, studentId: 1 }, { unique: true });
SubmissionSchema.index({ studentId: 1, status: 1 });
