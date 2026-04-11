import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { WebsocketGateway } from '../websocket/websocket.gateway';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private wsGateway: WebsocketGateway
  ) {}

  async create(name: string, email: string, password: string) {
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.userModel.create({ name, email, password: hashedPassword });
    this.wsGateway.server.emit('chat', {
      user: 'System',
      text: `${user.name} joined`,
      time: new Date(),
    });

    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async findAllUsers(): Promise<UserDocument[]> {
    return this.userModel.find().select('-password').exec();
  }
}
