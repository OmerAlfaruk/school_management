import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private model: Model<UserDocument>) {}

  async findAll(user: JwtPayload, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isActive: true };
    if (user.branchId) filter['branchId'] = user.branchId;
    const [data, total] = await Promise.all([
      this.model.find(filter).select('-passwordHash -refreshTokens').skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const user = await this.model.findById(id).select('-passwordHash -refreshTokens').lean();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: Record<string, unknown>) {
    const user = await this.model.findByIdAndUpdate(id, dto, { new: true }).select('-passwordHash -refreshTokens').lean();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async remove(id: string) {
    await this.model.findByIdAndUpdate(id, { isActive: false });
    return { message: 'User deactivated' };
  }
}
