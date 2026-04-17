import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { UserRole, AnnouncementPriority, NotificationChannel } from '@sms/shared';

export type AnnouncementDocument = Announcement & Document;
export type NotificationDocument = Notification & Document;

@Schema({ timestamps: true })
export class Announcement {
  @Prop({ type: Types.ObjectId, ref: 'Branch' })
  branchId?: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  content: string;

  @Prop({ type: [String], enum: Object.values(UserRole), default: [] })
  targetRoles: UserRole[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Class' }], default: [] })
  targetClassIds: Types.ObjectId[];

  @Prop({ enum: Object.values(AnnouncementPriority), default: AnnouncementPriority.NORMAL })
  priority: AnnouncementPriority;

  @Prop({ type: Date })
  scheduledAt?: Date;

  @Prop({ type: Date })
  sentAt?: Date;

  @Prop({ enum: ['draft', 'scheduled', 'sent'], default: 'draft' })
  status: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export const AnnouncementSchema = SchemaFactory.createForClass(Announcement);

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Announcement' })
  announcementId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  recipientId: Types.ObjectId;

  @Prop({ enum: Object.values(NotificationChannel), default: NotificationChannel.IN_APP })
  channel: NotificationChannel;

  @Prop({ enum: ['queued', 'sent', 'delivered', 'failed'], default: 'queued' })
  status: string;

  @Prop({ type: Date })
  deliveredAt?: Date;

  @Prop({ type: Date })
  readAt?: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ recipientId: 1, readAt: 1 });
