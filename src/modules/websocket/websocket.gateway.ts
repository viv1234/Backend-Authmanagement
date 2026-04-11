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
  private connectedUsers = new Map<string, string>();

  constructor(private readonly messagesService: MessagesService) {}

  handleConnection(client: Socket) {
    console.log('Client connected:', client.id);
  }

  handleDisconnect(client: Socket) {
    const userId = this.connectedUsers.get(client.id);

    if (userId) {
      this.connectedUsers.delete(client.id);  // Map se hata do
      // Sabko batao yeh user offline gaya
      this.server.emit('user-offline', { userId });
    }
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

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() payload: { room: string; userName: string },
    @ConnectedSocket() client: Socket
  ) {
    // Sirf doosre user ko batao — khud ko nahi
    client.broadcast.to(payload.room).emit('typing', {
      userName: payload.userName,
      room: payload.room
    });
  }

  @SubscribeMessage('stop-typing')
  handleStopTyping(
    @MessageBody() payload: { room: string },
    @ConnectedSocket() client: Socket
  ) {
    // Sirf doosre user ko batao
    client.broadcast.to(payload.room).emit('stop-typing', {
      room: payload.room
    });
  }

  @SubscribeMessage('register')
  handleRegister(
    @MessageBody() payload: {userId:string},
    @ConnectedSocket() client: Socket
  ){
    // undefined ya invalid userId reject karo
    if (!payload.userId || payload.userId === 'undefined') return;

    this.connectedUsers.set(client.id, payload.userId);
    client.broadcast.emit('user-online', { userId: payload.userId });

    // undefined filter karo + duplicate hata do (Set use karo)
    const onlineIds = [...new Set(
      Array.from(this.connectedUsers.values())
        .filter(id => id && id !== 'undefined')
    )];
    client.emit('online-users', { userIds: onlineIds });
  }
}
