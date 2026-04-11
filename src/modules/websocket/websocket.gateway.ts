import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from './messages.service';

@WebSocketGateway({ cors: { origin: '*' } })
export class WebsocketGateway {

  @WebSocketServer()
  server!: Server;

  constructor(private readonly messagesService: MessagesService) {}

  handleConnection(client: Socket) {
    console.log('Client connected:', client.id);
  }

  handleDisconnect(client: Socket) {
    console.log('Client disconnected:', client.id);
  }

  // Called when a user opens a chat with another user
  // 1. Joins the private Socket.IO room
  // 2. Sends the last 50 stored messages back to that client only
  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @MessageBody() payload: { currentUserId: string; targetUserId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = [payload.currentUserId, payload.targetUserId].sort().join('_');
    client.join(room);

    // Load history from MongoDB and send only to this client
    const history = await this.messagesService.getByRoom(room);
    client.emit('chat-history', history);
  }

  // Called when a user sends a message
  // 1. Saves the message to MongoDB
  // 2. Delivers to the other user in the room (sender already shows it via optimistic update)
  @SubscribeMessage('chat')
  async handleChat(
    @MessageBody() payload: { user: string; text: string; time: Date; room: string },
    @ConnectedSocket() client: Socket
  ) {
    // Persist first so the message is never lost
    await this.messagesService.save({
      user: payload.user,
      text: payload.text,
      room: payload.room,
      time: new Date()
    });

    // Broadcast to everyone else in the room (sender uses optimistic update)
    client.broadcast.to(payload.room).emit('chat', {
      user: payload.user,
      text: payload.text,
      time: new Date(),
      room: payload.room
    });
  }
}
