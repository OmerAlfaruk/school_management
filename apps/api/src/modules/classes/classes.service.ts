import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SchoolClass, ClassDocument } from './schemas/class.schema';
import { CreateClassDto } from './dto/create-class.dto';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class ClassesService {
  constructor(@InjectModel(SchoolClass.name) private model: Model<ClassDocument>) {}

  async create(dto: CreateClassDto) {
    return this.model.create(dto);
  }

  async findAll(user: JwtPayload, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isActive: true };
    if (user.branchId) filter['branchId'] = user.branchId;
    const [data, total] = await Promise.all([
      this.model.find(filter).populate('classTeacherId', 'employeeId userId').populate('subjectIds', 'name code').skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const cls = await this.model.findById(id).populate('classTeacherId subjectIds').lean();
    if (!cls) throw new NotFoundException('Class not found');
    return cls;
  }

  async update(id: string, dto: Partial<CreateClassDto>) {
    const cls = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!cls) throw new NotFoundException('Class not found');
    return cls;
  }

  async assignSubjects(id: string, subjectIds: string[]) {
    const cls = await this.model.findByIdAndUpdate(
      id,
      { $addToSet: { subjectIds: { $each: subjectIds } } },
      { new: true },
    ).lean();
    if (!cls) throw new NotFoundException('Class not found');
    return cls;
  }

  async incrementEnrollment(id: string) {
    const cls = await this.model.findById(id);
    if (!cls) throw new NotFoundException('Class not found');
    if (cls.currentEnrollment >= cls.capacity) throw new BadRequestException('Class is at full capacity');
    cls.currentEnrollment += 1;
    await cls.save();
    return cls;
  }

  async remove(id: string) {
    await this.model.findByIdAndUpdate(id, { isActive: false });
    return { message: 'Class deactivated' };
  }
}
