import { Injectable } from '@nestjs/common';

@Injectable()
export class WebsocketService {

  generateBotReply(message: string): string {
    return `Bot says: ${message}`;
  }

}