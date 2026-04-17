import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AssetCondition } from '@sms/shared';

export type AssetDocument = Asset & Document;

@Schema({ timestamps: true })
export class Asset {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Branch' })
  branchId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  assetId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  category: string;

  @Prop({ enum: Object.values(AssetCondition), default: AssetCondition.NEW })
  condition: AssetCondition;

  @Prop({ type: Date })
  purchaseDate?: Date;

  @Prop({ type: Number })
  purchasePrice?: number;

  @Prop({ required: true })
  location: string;

  @Prop()
  assignedTo?: string;

  @Prop({
    type: [{ date: Date, description: String, cost: Number }],
    default: [],
    _id: false,
  })
  maintenanceHistory: Array<{ date: Date; description: string; cost?: number }>;

  @Prop({ default: true })
  isActive: boolean;
}

export const AssetSchema = SchemaFactory.createForClass(Asset);
AssetSchema.index({ branchId: 1, category: 1 });
AssetSchema.index({ assetId: 1 }, { unique: true });
