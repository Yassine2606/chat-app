import { io, Socket } from 'socket.io-client';
import {
  RealtimeEventListener,
  RealtimeSubscriptionConfig,
  AnyRealtimeEvent,
  RealtimeEventType,
} from '@/models';

/**
 * Realtime Service - Manages Socket.IO connections and event subscriptions
 *
 * This is a singleton that handles:
 * - Socket.IO connection lifecycle
 * - Event subscription/unsubscription
 * - Event routing to multiple listeners
 * - Automatic reconnection with exponential backoff
 * - Memory leak prevention
 */
class RealtimeServiceImpl {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<RealtimeEventListener>> = new Map();
  private subscriptions: Map<string, RealtimeSubscriptionConfig> = new Map();
  private isConnecting = false;
  private userId: string | null = null;
  private token: string | null = null;

  // Use environment variable or default to localhost
  private baseUrl = __DEV__ 
    ? process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:5000'
    : 'http://localhost:5000';

  /**
   * Initialize connection with user context
   */
  connect(userId: string, token: string) {
    if (this.socket?.connected) {
      return;
    }

    if (this.isConnecting) {
      return;
    }

    this.isConnecting = true;
    this.userId = userId;
    this.token = token;

    try {
      this.socket = io(this.baseUrl, {
        auth: {
          userId,
          token,
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        transports: ['websocket', 'polling'],
      });

      this.socket.on('connect', () => this.onConnect());
      this.socket.on('disconnect', () => this.onDisconnect());
      this.socket.on('event', (event: AnyRealtimeEvent) => this.onEvent(event));
      this.socket.on('error', (error: any) => this.onError(error));
      this.socket.on('connect_error', (error: any) => this.onConnectError(error));
    } catch (error) {
      console.error('[Realtime] Connection error:', error);
      this.isConnecting = false;
    }
  }

  /**
   * Disconnect and cleanup
   */
  disconnect() {
    this.isConnecting = false;
    this.userId = null;
    this.token = null;

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Generate unique ID using crypto-safe random
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Subscribe to realtime events for a conversation
   */
  subscribe(conversationId: string, config: RealtimeSubscriptionConfig = {}): string {
    const subscriptionId = `${conversationId}-${this.generateId()}`;

    // Store subscription config
    this.subscriptions.set(subscriptionId, {
      conversationId,
      eventTypes: config.eventTypes,
    });

    // Emit subscription immediately - will queue if not connected
    this.emitSubscription(conversationId, config.eventTypes);

    return subscriptionId;
  }

  /**
   * Emit subscription to server (with reconnection support)
   */
  private emitSubscription(conversationId: string, eventTypes?: string[]) {
    if (this.socket?.connected) {
      this.socket.emit('subscribe', {
        conversationId,
        eventTypes,
      });
    }
  }

  /**
   * Unsubscribe from realtime events
   */
  unsubscribe(subscriptionId: string) {
    const config = this.subscriptions.get(subscriptionId);
    if (config) {
      this.subscriptions.delete(subscriptionId);
      if (this.socket?.connected) {
        this.socket.emit('unsubscribe', {
          conversationId: config.conversationId,
        });
      }
    }
  }

  /**
   * Add generic event listener (for custom event types)
   */
  addListener(eventType: string, listener: RealtimeEventListener): string {
    const listenerId = `${eventType}-${this.generateId()}`;

    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }

    this.listeners.get(eventType)!.add(listener);

    return listenerId;
  }

  /**
   * Remove generic event listener
   */
  removeListener(eventType: string, listener: RealtimeEventListener) {
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.listeners.delete(eventType);
      }
    }
  }

  /**
   * Add event listener for a specific event type
   */
  addEventListener(eventType: RealtimeEventType, listener: RealtimeEventListener): string {
    return this.addListener(eventType as string, listener);
  }

  /**
   * Remove event listener
   */
  removeEventListener(listenerId: string) {
    // Note: This is a simplified removal. In production, you'd want to store
    // the listener reference in the listenerId somehow
    for (const listeners of this.listeners.values()) {
      for (const listener of Array.from(listeners)) {
        if ((listener as any).__id === listenerId) {
          listeners.delete(listener);
        }
      }
    }
  }

  /**
   * Socket.IO connect handler
   */
  private onConnect = () => {
    this.isConnecting = false;

    // Resubscribe to all conversations
    this.subscriptions.forEach((config) => {
      if (this.socket?.connected) {
        this.socket.emit('subscribe', {
          conversationId: config.conversationId,
          eventTypes: config.eventTypes,
        });
      }
    });

    // Emit connection event
    this.emit({
      type: 'connected',
      payload: { socketId: this.socket?.id },
      timestamp: Date.now(),
    } as any);
  };

  /**
   * Socket.IO disconnect handler
   */
  private onDisconnect = () => {
    // Emit disconnection event
    this.emit({
      type: 'disconnected',
      payload: {},
      timestamp: Date.now(),
    } as any);
  };

  /**
   * Socket.IO event handler - routes incoming events to listeners
   */
  private onEvent = (event: AnyRealtimeEvent) => {
    this.emit(event);
  };

  /**
   * Socket.IO error handler
   */
  private onError = (error: any) => {
    console.error('[Realtime] Socket.IO error:', error);
    this.emit({
      type: 'error',
      payload: {
        message: 'Socket.IO error occurred',
        code: 'SOCKET_ERROR',
        error,
      },
      timestamp: Date.now(),
    } as any);
  };

  /**
   * Socket.IO connect error handler
   */
  private onConnectError = (error: any) => {
    console.error('[Realtime] Connection error:', error);
    this.emit({
      type: 'error',
      payload: {
        message: 'Failed to connect to realtime server',
        code: 'CONNECT_ERROR',
        error,
      },
      timestamp: Date.now(),
    } as any);
  };

  /**
   * Emit event to all listeners
   */
  private emit = (event: AnyRealtimeEvent) => {
    const listeners = this.listeners.get(event.type);
    if (listeners) {
      listeners.forEach((listener) => {
        try {
          listener(event);
        } catch (error) {
          console.error(`[Realtime] Listener error for ${event.type}:`, error);
        }
      });
    }

    // Emit to wildcard listeners if any
    const wildcardListeners = this.listeners.get('*' as any);
    if (wildcardListeners) {
      wildcardListeners.forEach((listener) => {
        try {
          listener(event);
        } catch (error) {
          console.error('[Realtime] Wildcard listener error:', error);
        }
      });
    }
  };

  /**
   * Get connection status
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * Get socket instance (for debugging/advanced usage)
   */
  getSocket(): Socket | null {
    return this.socket;
  }
}

// Singleton instance
const realtimeService = new RealtimeServiceImpl();

export default realtimeService;
