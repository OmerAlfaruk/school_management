import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Asset, AssetDocument } from './schemas/asset.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class InventoryService {
  constructor(@InjectModel(Asset.name) private model: Model<AssetDocument>) {}

  async create(dto: Record<string, unknown>) {
    const assetId = `AST${Date.now().toString().slice(-8)}`;
    return this.model.create({ ...dto, assetId });
  }

  async findAll(user: JwtPayload, pagination: PaginationDto, branchId?: string) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isActive: true };
    const targetBranch = branchId ?? user.branchId;
    if (targetBranch) filter['branchId'] = targetBranch;
    const [data, total] = await Promise.all([
      this.model.find(filter).skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const asset = await this.model.findById(id).lean();
    if (!asset) throw new NotFoundException('Asset not found');
    return asset;
  }

  async update(id: string, dto: Record<string, unknown>) {
    const asset = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!asset) throw new NotFoundException('Asset not found');
    return asset;
  }

  async transfer(id: string, newBranchId: string, reason: string) {
    const asset = await this.model.findByIdAndUpdate(
      id,
      { branchId: newBranchId, $push: { maintenanceHistory: { date: new Date(), description: `Transferred: ${reason}` } } },
      { new: true },
    ).lean();
    if (!asset) throw new NotFoundException('Asset not found');
    return asset;
  }

  async getReport(branchId?: string) {
    const match: Record<string, unknown> = { isActive: true };
    if (branchId) match['branchId'] = branchId;
    return this.model.aggregate([
      { $match: match },
      { $group: { _id: { branchId: '$branchId', category: '$category', condition: '$condition' }, count: { $sum: 1 }, totalValue: { $sum: '$purchasePrice' } } },
      { $sort: { '_id.branchId': 1, '_id.category': 1 } },
    ]);
  }

  async remove(id: string) {
    await this.model.findByIdAndUpdate(id, { isActive: false });
    return { message: 'Asset deactivated' };
  }
}
