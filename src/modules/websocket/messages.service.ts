import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message } from './schemas/message.schema';

@Injectable()
export class MessagesService {

  constructor(
    @InjectModel(Message.name) private messageModel: Model<Message>
  ) {}

  // Persist a new message to MongoDB
  async save(data: { user: string; text: string; room: string; time: Date }): Promise<Message> {
    return this.messageModel.create(data);
  }

  // Load the last 50 messages for a room, oldest first
  async getByRoom(room: string): Promise<Message[]> {
    return this.messageModel
      .find({ room })
      .sort({ time: 1 })
      .limit(50)
      .lean()
      .exec() as unknown as Message[];
  }
}
