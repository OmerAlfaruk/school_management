import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BusDocument = Bus & Document;
export type RouteDocument = Route & Document;

@Schema({ timestamps: true })
export class Bus {
  @Prop({ required: true, unique: true })
  registrationNumber: string;

  @Prop({ required: true, min: 1 })
  capacity: number;

  @Prop({ default: 0 })
  currentOccupancy: number;

  @Prop({ type: Types.ObjectId, ref: 'Route' })
  routeId?: Types.ObjectId;

  @Prop({ type: { name: String, phone: String, licenseNumber: String }, _id: false })
  driverInfo?: { name: string; phone: string; licenseNumber?: string };

  @Prop({ default: true })
  isActive: boolean;
}

export const BusSchema = SchemaFactory.createForClass(Bus);

@Schema({ timestamps: true })
export class Route {
  @Prop({ required: true })
  name: string;

  @Prop({
    type: [{ name: String, time: String, order: Number }],
    default: [],
    _id: false,
  })
  stops: Array<{ name: string; time: string; order: number }>;

  @Prop({ type: Types.ObjectId, ref: 'Bus' })
  busId?: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Student' }], default: [] })
  studentIds: Types.ObjectId[];
}

export const RouteSchema = SchemaFactory.createForClass(Route);
