import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Student, StudentDocument } from './schemas/student.schema';
import { CreateStudentDto, TransferStudentDto } from './dto/create-student.dto';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class StudentsService {
  constructor(@InjectModel(Student.name) private model: Model<StudentDocument>) {}

  private generateStudentId(): string {
    const year = new Date().getFullYear().toString().slice(-2);
    const random = Math.floor(10000 + Math.random() * 90000).toString();
    return `STU${year}${random}`;
  }

  async create(dto: CreateStudentDto) {
    const studentId = this.generateStudentId();
    return this.model.create({
      branchId: dto.branchId,
      classId: dto.classId,
      studentId,
      parentIds: dto.parentIds ?? [],
      personalInfo: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: dto.dateOfBirth,
        gender: dto.gender,
      },
      enrollmentHistory: [{ classId: dto.classId, branchId: dto.branchId, fromDate: new Date() }],
    });
  }

  async findAll(user: JwtPayload, pagination: PaginationDto, branchId?: string) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = {};
    if (branchId) filter['branchId'] = branchId;
    else if (user.branchId) filter['branchId'] = user.branchId;

    const [data, total] = await Promise.all([
      this.model.find(filter).populate('classId', 'name section').skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const student = await this.model.findById(id).populate('classId branchId parentIds').lean();
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async update(id: string, dto: Partial<CreateStudentDto>) {
    const student = await this.model.findByIdAndUpdate(
      id,
      { $set: { 'personalInfo.firstName': dto.firstName, 'personalInfo.lastName': dto.lastName } },
      { new: true },
    ).lean();
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async transfer(id: string, dto: TransferStudentDto) {
    const student = await this.model.findById(id);
    if (!student) throw new NotFoundException('Student not found');

    // Close current enrollment
    const lastRecord = student.enrollmentHistory[student.enrollmentHistory.length - 1];
    if (lastRecord) lastRecord.toDate = new Date();

    student.enrollmentHistory.push({
      classId: dto.classId as unknown as import('mongoose').Types.ObjectId,
      branchId: dto.branchId as unknown as import('mongoose').Types.ObjectId,
      fromDate: new Date(),
      reason: dto.reason,
    });
    student.classId = dto.classId as unknown as import('mongoose').Types.ObjectId;
    student.branchId = dto.branchId as unknown as import('mongoose').Types.ObjectId;
    await student.save();
    return student;
  }

  async getHistory(id: string) {
    const student = await this.model.findById(id).select('enrollmentHistory studentId personalInfo').lean();
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async remove(id: string) {
    const student = await this.model.findByIdAndUpdate(id, { status: 'inactive' }, { new: true }).lean();
    if (!student) throw new NotFoundException('Student not found');
    return { message: 'Student deactivated' };
  }
}
