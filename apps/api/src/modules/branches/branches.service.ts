import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Branch, BranchDocument } from './schemas/branch.schema';
import { CreateBranchDto } from './dto/create-branch.dto';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';

@Injectable()
export class BranchesService {
  constructor(@InjectModel(Branch.name) private model: Model<BranchDocument>) {}

  async create(dto: CreateBranchDto) {
    return this.model.create(dto);
  }

  async findAll(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.model.find().skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const branch = await this.model.findById(id).lean();
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }

  async update(id: string, dto: Partial<CreateBranchDto>) {
    const branch = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }

  async remove(id: string) {
    const branch = await this.model.findByIdAndUpdate(id, { isActive: false }, { new: true }).lean();
    if (!branch) throw new NotFoundException('Branch not found');
    return { message: 'Branch deactivated' };
  }
}
