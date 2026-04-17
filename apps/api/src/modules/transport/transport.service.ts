import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Bus, BusDocument, Route, RouteDocument } from './schemas/transport.schema';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';

@Injectable()
export class TransportService {
  constructor(
    @InjectModel(Bus.name) private busModel: Model<BusDocument>,
    @InjectModel(Route.name) private routeModel: Model<RouteDocument>,
  ) {}

  async createBus(dto: Record<string, unknown>) { return this.busModel.create(dto); }
  async createRoute(dto: Record<string, unknown>) { return this.routeModel.create(dto); }

  async findBuses(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.busModel.find({ isActive: true }).populate('routeId', 'name').skip((page - 1) * limit).limit(limit).lean(),
      this.busModel.countDocuments({ isActive: true }),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findRoutes(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const [data, total] = await Promise.all([
      this.routeModel.find().populate('busId', 'registrationNumber').skip((page - 1) * limit).limit(limit).lean(),
      this.routeModel.countDocuments(),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async assignStudent(routeId: string, studentId: string) {
    const route = await this.routeModel.findById(routeId);
    if (!route) throw new NotFoundException('Route not found');

    if (route.busId) {
      const bus = await this.busModel.findById(route.busId);
      if (bus && bus.currentOccupancy >= bus.capacity) {
        throw new BadRequestException('Bus is at full capacity');
      }
      if (bus) { bus.currentOccupancy += 1; await bus.save(); }
    }

    await this.routeModel.findByIdAndUpdate(routeId, { $addToSet: { studentIds: studentId } });
    return { message: 'Student assigned to route' };
  }

  async getRouteStudents(routeId: string) {
    const route = await this.routeModel.findById(routeId).populate('studentIds', 'studentId personalInfo').lean();
    if (!route) throw new NotFoundException('Route not found');
    return route.studentIds;
  }
}
