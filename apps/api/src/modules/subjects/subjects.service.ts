import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Subject, SubjectDocument } from './schemas/subject.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';

@Injectable()
export class SubjectsService {
  constructor(@InjectModel(Subject.name) private model: Model<SubjectDocument>) {}

  async create(dto: { name: string; code: string; description?: string }) {
    return this.model.create(dto);
  }

  async findAll(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.model.find({ isActive: true }).skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments({ isActive: true }),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const subject = await this.model.findById(id).lean();
    if (!subject) throw new NotFoundException('Subject not found');
    return subject;
  }

  async update(id: string, dto: Partial<{ name: string; code: string; description: string }>) {
    const subject = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!subject) throw new NotFoundException('Subject not found');
    return subject;
  }

  async remove(id: string) {
    await this.model.findByIdAndUpdate(id, { isActive: false });
    return { message: 'Subject deactivated' };
  }
}
