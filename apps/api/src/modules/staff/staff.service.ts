import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Staff, StaffDocument } from './schemas/staff.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class StaffService {
  constructor(@InjectModel(Staff.name) private model: Model<StaffDocument>) {}

  async create(dto: Record<string, unknown>) {
    const employeeId = `STF${Date.now().toString().slice(-6)}`;
    return this.model.create({ ...dto, employeeId });
  }

  async findAll(user: JwtPayload, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isActive: true };
    if (user.branchId) filter['branchId'] = user.branchId;
    const [data, total] = await Promise.all([
      this.model.find(filter).populate('userId', 'email profile').skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const staff = await this.model.findById(id).populate('userId branchId').lean();
    if (!staff) throw new NotFoundException('Staff not found');
    return staff;
  }

  async update(id: string, dto: Record<string, unknown>) {
    const staff = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!staff) throw new NotFoundException('Staff not found');
    return staff;
  }

  async remove(id: string) {
    await this.model.findByIdAndUpdate(id, { isActive: false });
    return { message: 'Staff deactivated' };
  }
}
