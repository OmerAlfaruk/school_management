import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Teacher, TeacherDocument } from './schemas/teacher.schema';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class TeachersService {
  constructor(@InjectModel(Teacher.name) private model: Model<TeacherDocument>) {}

  private generateEmployeeId(): string {
    return `TCH${Date.now().toString().slice(-6)}`;
  }

  async create(dto: CreateTeacherDto) {
    return this.model.create({ ...dto, employeeId: this.generateEmployeeId() });
  }

  async findAll(user: JwtPayload, pagination: PaginationDto) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isActive: true };
    if (user.branchId) filter['branchId'] = user.branchId;
    const [data, total] = await Promise.all([
      this.model.find(filter).populate('userId', 'email profile').populate('subjectIds', 'name code').skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const teacher = await this.model.findById(id).populate('userId branchId subjectIds').lean();
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async getSchedule(id: string) {
    const teacher = await this.model.findById(id).select('classAssignments employeeId').populate('classAssignments.classId classAssignments.subjectId').lean();
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async update(id: string, dto: Partial<CreateTeacherDto>) {
    const teacher = await this.model.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async remove(id: string) {
    await this.model.findByIdAndUpdate(id, { isActive: false });
    return { message: 'Teacher deactivated' };
  }
}
