import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Parent, ParentDocument } from './schemas/parent.schema';
import { CreateParentDto } from './dto/create-parent.dto';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';

@Injectable()
export class ParentsService {
  constructor(@InjectModel(Parent.name) private model: Model<ParentDocument>) {}

  async create(dto: CreateParentDto) {
    return this.model.create(dto);
  }

  async findAll(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.model.find().populate('userId', 'email profile').populate('studentIds', 'studentId personalInfo').skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const parent = await this.model.findById(id).populate('userId', 'email profile').populate('studentIds').lean();
    if (!parent) throw new NotFoundException('Parent not found');
    return parent;
  }

  async getStudents(id: string) {
    const parent = await this.model.findById(id).populate('studentIds').lean();
    if (!parent) throw new NotFoundException('Parent not found');
    return parent.studentIds;
  }

  async linkStudent(id: string, studentId: string) {
    const parent = await this.model.findByIdAndUpdate(
      id,
      { $addToSet: { studentIds: studentId } },
      { new: true },
    ).lean();
    if (!parent) throw new NotFoundException('Parent not found');
    return parent;
  }

  async unlinkStudent(id: string, studentId: string) {
    const parent = await this.model.findByIdAndUpdate(
      id,
      { $pull: { studentIds: studentId } },
      { new: true },
    ).lean();
    if (!parent) throw new NotFoundException('Parent not found');
    return parent;
  }

  async update(id: string, dto: Partial<CreateParentDto>) {
    const parent = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!parent) throw new NotFoundException('Parent not found');
    return parent;
  }
}
