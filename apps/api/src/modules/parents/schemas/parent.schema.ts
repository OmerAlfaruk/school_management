import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ParentDocument = Parent & Document;

@Schema({ timestamps: true })
export class Parent {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Student' }], default: [] })
  studentIds: Types.ObjectId[];

  @Prop({ type: Object })
  contactInfo: { phone: string; email: string; address?: Record<string, string> };

  @Prop({
    type: [{ name: String, relationship: String, phone: String, email: String }],
    default: [],
    _id: false,
  })
  emergencyContacts: Array<{ name: string; relationship: string; phone: string; email?: string }>;
}

export const ParentSchema = SchemaFactory.createForClass(Parent);
ParentSchema.index({ userId: 1 }, { unique: true });
