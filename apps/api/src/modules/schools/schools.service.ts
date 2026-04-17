import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { School, SchoolDocument } from './schemas/school.schema';
import { CreateSchoolDto } from './dto/create-school.dto';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';

@Injectable()
export class SchoolsService {
  constructor(@InjectModel(School.name) private model: Model<SchoolDocument>) {}

  async create(dto: CreateSchoolDto) {
    return this.model.create(dto);
  }

  async findAll(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.model.find().skip(skip).limit(limit).lean(),
      this.model.countDocuments(),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const school = await this.model.findById(id).lean();
    if (!school) throw new NotFoundException('School not found');
    return school;
  }

  async update(id: string, dto: Partial<CreateSchoolDto>) {
    const school = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!school) throw new NotFoundException('School not found');
    return school;
  }

  async remove(id: string) {
    const school = await this.model.findByIdAndUpdate(id, { isActive: false }, { new: true }).lean();
    if (!school) throw new NotFoundException('School not found');
    return { message: 'School deactivated' };
  }
}
