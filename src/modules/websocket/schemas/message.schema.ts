import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema()
export class Message extends Document {

  @Prop({ required: true })
  user: string;   // sender's display name

  @Prop({ required: true })
  text: string;

  @Prop({ required: true })
  room: string;   // sorted userId pair e.g. "3_7"

  @Prop({ default: () => new Date() })
  time: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
