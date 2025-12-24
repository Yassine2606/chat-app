import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { verifyToken } from '../Middlewares/isAuth';
import { getSocketIOOrigins } from '../Configs/vars';
import { transformMessageForClient } from '../utils/messageTransformer';

/**
 * Realtime Service - Manages WebSocket connections and broadcasts events
 * 
 * Responsibilities:
 * - Accept WebSocket connections
 * - Authenticate users via JWT
 * - Manage conversation rooms
 * - Broadcast message events (new, updated, deleted, status)
 * - Broadcast conversation updates
 * - Handle read receipts
 * - Manage connection lifecycle
 */
class RealtimeService {
  private io: SocketIOServer | null = null;
  private userConnections: Map<string, Set<string>> = new Map(); // userId -> Set of socketIds

  /**
   * Initialize Socket.IO with the HTTP server
   */
  initializeSocket(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: getSocketIOOrigins(),
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    // Setup middleware for authentication
    this.io.use((socket, next) => {
      this.authenticateSocket(socket, next);
    });

    // Setup connection handlers
    this.io.on('connection', (socket) => {
      this.handleConnection(socket);
    });

    console.log('✓ WebSocket server initialized');
  }

  /**
   * Authenticate WebSocket connections via JWT
   */
  private authenticateSocket(socket: any, next: (err?: any) => void) {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      const userId = socket.handshake.auth.userId || socket.handshake.query.userId;

      if (!token || !userId) {
        return next(new Error('Authentication failed: missing token or userId'));
      }

      // Verify JWT token
      try {
        const decoded = verifyToken(token);
        if (decoded.id !== userId) {
          return next(new Error('Authentication failed: token mismatch'));
        }
        socket.userId = userId;
        socket.user = decoded;
        next();
      } catch (error) {
        return next(new Error('Authentication failed: invalid token'));
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle new WebSocket connection
   */
  private handleConnection(socket: Socket) {
    const userId = (socket as any).userId;
    console.log(`[Realtime] User ${userId} connected (${socket.id})`);

    // Track user connections
    if (!this.userConnections.has(userId)) {
      this.userConnections.set(userId, new Set());
    }
    this.userConnections.get(userId)!.add(socket.id);

    // Setup event handlers
    socket.on('subscribe', (data: any) => {
      this.handleSubscribe(socket, data);
    });

    socket.on('unsubscribe', (data: any) => {
      this.handleUnsubscribe(socket, data);
    });

    socket.on('disconnect', () => {
      this.handleDisconnect(socket);
    });

    socket.on('error', (error: any) => {
      console.error(`[Realtime] Socket error for ${userId}:`, error);
    });

    socket.on('ping', () => {
      socket.emit('pong');
    });
  }

  /**
   * Handle subscription to a conversation
   */
  private handleSubscribe(socket: Socket, data: any) {
    const conversationId = data.conversationId;
    if (conversationId) {
      socket.join(`conversation:${conversationId}`);
      console.log(`[Realtime] User subscribed to conversation ${conversationId}`);
    }
  }

  /**
   * Handle unsubscription from a conversation
   */
  private handleUnsubscribe(socket: Socket, data: any) {
    const conversationId = data.conversationId;
    if (conversationId) {
      socket.leave(`conversation:${conversationId}`);
      console.log(`[Realtime] User unsubscribed from conversation ${conversationId}`);
    }
  }

  /**
   * Handle disconnection
   */
  private handleDisconnect(socket: Socket) {
    const userId = (socket as any).userId;
    const userSockets = this.userConnections.get(userId);
    
    if (userSockets) {
      userSockets.delete(socket.id);
      if (userSockets.size === 0) {
        this.userConnections.delete(userId);
      }
    }

    console.log(`[Realtime] User ${userId} disconnected`);
  }

  /**
   * Broadcast new message event to conversation
   */
  broadcastNewMessage(conversationId: string, message: any) {
    if (!this.io) return;

    const event = {
      type: 'message:new',
      conversationId,
      payload: transformMessageForClient(message),
      timestamp: Date.now(),
    };

    this.io.to(`conversation:${conversationId}`).emit('event', event);
    console.log(`[Realtime] Broadcasted new message to ${conversationId}`);
    
    // Auto-mark as delivered if any recipient is connected
    // This happens when message reaches recipient's device
    const recipientSockets = this.getConversationSockets(conversationId);
    if (recipientSockets.length > 0) {
      // At least one recipient is online - mark as delivered
      setTimeout(() => {
        this.broadcastMessageStatus(conversationId, message.id, 'delivered');
      }, 100);
    }
  }

  /**
   * Broadcast message status update (sent/delivered/read)
   */
  broadcastMessageStatus(conversationId: string, messageId: string, status: string) {
    if (!this.io) return;

    const event = {
      type: 'message:status',
      conversationId,
      payload: {
        messageId,
        status,
      },
      timestamp: Date.now(),
    };

    this.io.to(`conversation:${conversationId}`).emit('event', event);
    console.log(`[Realtime] Broadcasted message status: ${messageId} -> ${status}`);
  }

  /**
   * Broadcast message update (edit)
   */
  broadcastMessageUpdate(conversationId: string, message: any) {
    if (!this.io) return;

    const event = {
      type: 'message:updated',
      conversationId,
      payload: transformMessageForClient(message),
      timestamp: Date.now(),
    };

    this.io.to(`conversation:${conversationId}`).emit('event', event);
    console.log(`[Realtime] Broadcasted message update to ${conversationId}`);
  }

  /**
   * Broadcast message deletion
   */
  broadcastMessageDelete(conversationId: string, messageId: string) {
    if (!this.io) return;

    const event = {
      type: 'message:deleted',
      conversationId,
      payload: {
        messageId,
      },
      timestamp: Date.now(),
    };

    this.io.to(`conversation:${conversationId}`).emit('event', event);
    console.log(`[Realtime] Broadcasted message deletion to ${conversationId}`);
  }

  /**
   * Broadcast conversation update
   */
  broadcastConversationUpdate(conversationId: string, chat: any, userIds: string[]) {
    if (!this.io) return;

    const event = {
      type: 'conversation:updated',
      conversationId,
      payload: chat,
      timestamp: Date.now(),
    };

    // Send to all users in the conversation
    userIds.forEach((userId) => {
      const sockets = this.userConnections.get(userId);
      if (sockets) {
        sockets.forEach((socketId) => {
          this.io!.to(socketId).emit('event', event);
        });
      }
    });

    console.log(`[Realtime] Broadcasted conversation update to ${conversationId}`);
  }

  /**
   * Broadcast read receipt
   */
  broadcastReadReceipt(conversationId: string, messageId: string, userId: string, userName: string) {
    if (!this.io) return;

    const event = {
      type: 'read-receipt:new',
      conversationId,
      payload: {
        messageId,
        conversationId,
        userId,
        userName,
        readAt: Date.now(),
      },
      timestamp: Date.now(),
    };

    this.io.to(`conversation:${conversationId}`).emit('event', event);
    console.log(`[Realtime] Broadcasted read receipt to ${conversationId}`);
  }

  /**
   * Broadcast unread count update for a conversation
   */
  broadcastUnreadCountUpdate(userId: string, conversationId: string, unreadCount: number) {
    if (!this.io) return;

    const event = {
      type: 'unread-count:updated',
      conversationId,
      payload: {
        conversationId,
        unreadCount,
      },
      timestamp: Date.now(),
    };

    // Send to the specific user across all devices
    const sockets = this.userConnections.get(userId);
    if (sockets) {
      sockets.forEach((socketId) => {
        this.io!.to(socketId).emit('event', event);
      });
    }

    console.log(`[Realtime] Broadcasted unread count update to user ${userId}`);
  }

  /**
   * Broadcast total unread count update for a user
   */
  broadcastTotalUnreadCountUpdate(userId: string, totalUnread: number) {
    if (!this.io) return;

    const event = {
      type: 'total-unread:updated',
      payload: {
        totalUnread,
      },
      timestamp: Date.now(),
    };

    // Send to the specific user across all devices
    const sockets = this.userConnections.get(userId);
    if (sockets) {
      sockets.forEach((socketId) => {
        this.io!.to(socketId).emit('event', event);
      });
    }

    console.log(`[Realtime] Broadcasted total unread count update to user ${userId}`);
  }

  /**
   * Broadcast conversation read event (when user marks entire conversation as read)
   */
  broadcastConversationRead(conversationId: string, userId: string, userName: string) {
    if (!this.io) return;

    const event = {
      type: 'conversation:read',
      conversationId,
      payload: {
        conversationId,
        userId,
        userName,
        readAt: Date.now(),
      },
      timestamp: Date.now(),
    };

    this.io.to(`conversation:${conversationId}`).emit('event', event);
    console.log(`[Realtime] Broadcasted conversation read to ${conversationId}`);
  }

  /**
   * Send event to specific user
   */
  sendToUser(userId: string, eventType: string, data: any) {
    if (!this.io) return;

    const sockets = this.userConnections.get(userId);
    if (sockets) {
      sockets.forEach((socketId) => {
        this.io!.to(socketId).emit('event', {
          type: eventType,
          payload: data,
          timestamp: Date.now(),
        });
      });
    }
  }

  /**
   * Get list of connected users
   */
  getConnectedUsers(): string[] {
    return Array.from(this.userConnections.keys());
  }

  /**
   * Check if user is connected
   */
  isUserConnected(userId: string): boolean {
    return this.userConnections.has(userId) && this.userConnections.get(userId)!.size > 0;
  }

  /**
   * Get all sockets in a conversation room
   */
  private getConversationSockets(conversationId: string): string[] {
    if (!this.io) return [];
    const room = this.io.sockets.adapter.rooms.get(`conversation:${conversationId}`);
    return room ? Array.from(room) : [];
  }
}

export default new RealtimeService();
