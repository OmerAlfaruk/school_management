import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Announcement, AnnouncementDocument, Notification, NotificationDocument } from './schemas/communication.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class CommunicationService {
  constructor(
    @InjectModel(Announcement.name) private announcementModel: Model<AnnouncementDocument>,
    @InjectModel(Notification.name) private notificationModel: Model<NotificationDocument>,
  ) {}

  async createAnnouncement(dto: Record<string, unknown>, user: JwtPayload) {
    const announcement = await this.announcementModel.create({ ...dto, createdBy: user.sub });

    // Mock dispatch — in production, integrate SMS/email provider
    console.log(`[MOCK] Dispatching announcement "${announcement.title}" via in-app`);

    await this.announcementModel.findByIdAndUpdate(announcement._id, {
      status: 'sent',
      sentAt: new Date(),
    });

    return announcement;
  }

  async findAnnouncements(user: JwtPayload, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = {};
    if (user.branchId) filter['$or'] = [{ branchId: user.branchId }, { branchId: null }];
    const [data, total] = await Promise.all([
      this.announcementModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.announcementModel.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async markRead(notificationId: string, userId: string) {
    const notification = await this.notificationModel.findOneAndUpdate(
      { _id: notificationId, recipientId: userId },
      { readAt: new Date(), status: 'delivered' },
      { new: true },
    ).lean();
    if (!notification) throw new NotFoundException('Notification not found');
    return notification;
  }

  async getMyNotifications(userId: string, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.notificationModel.find({ recipientId: userId }).populate('announcementId').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.notificationModel.countDocuments({ recipientId: userId }),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }
}
