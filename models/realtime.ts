import { Message, Chat } from './index';

/**
 * Realtime event types for WebSocket communication
 */
export type RealtimeEventType =
  | 'message:new'
  | 'message:updated'
  | 'message:deleted'
  | 'message:status'
  | 'conversation:updated'
  | 'read-receipt:new'
  | 'conversation:read'
  | 'unread-count:updated'
  | 'error'
  | 'reconnect';

/**
 * Base event structure
 */
export interface RealtimeEvent<T = any> {
  type: RealtimeEventType;
  payload: T;
  timestamp: number;
  conversationId?: string;
}

/**
 * Message events
 */
export interface MessageNewEvent extends RealtimeEvent<Message> {
  type: 'message:new';
  conversationId: string;
  payload: Message;
}

export interface MessageUpdatedEvent extends RealtimeEvent<Message> {
  type: 'message:updated';
  conversationId: string;
  payload: Message;
}

export interface MessageDeletedEvent extends RealtimeEvent<{ messageId: string }> {
  type: 'message:deleted';
  conversationId: string;
}

export interface MessageStatusEvent extends RealtimeEvent<{ messageId: string; status: Message['status'] }> {
  type: 'message:status';
  conversationId: string;
}

/**
 * Conversation events
 */
export interface ConversationUpdatedEvent extends RealtimeEvent<Chat> {
  type: 'conversation:updated';
  conversationId: string;
  payload: Chat;
}

/**
 * Read receipt events
 */
export interface ReadReceiptEvent extends RealtimeEvent<{
  messageId: string;
  conversationId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  readAt: number;
}> {
  type: 'read-receipt:new';
  conversationId: string;
}

/**
 * Conversation read event (bulk read receipt)
 */
export interface ConversationReadEvent extends RealtimeEvent<{
  conversationId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  readAt: number;
}> {
  type: 'conversation:read';
  conversationId: string;
}

/**
 * Unread count update event
 */
export interface UnreadCountEvent extends RealtimeEvent<{
  conversationId: string;
  unreadCount: number;
}> {
  type: 'unread-count:updated';
  conversationId: string;
}

/**
 * Error events
 */
export interface RealtimeErrorEvent extends RealtimeEvent<{ message: string; code?: string }> {
  type: 'error';
}

/**
 * Reconnection events
 */
export interface RealtimeReconnectEvent extends RealtimeEvent<{ attempt: number }> {
  type: 'reconnect';
}

/**
 * Union of all possible events
 */
export type AnyRealtimeEvent =
  | MessageNewEvent
  | MessageUpdatedEvent
  | MessageDeletedEvent
  | MessageStatusEvent
  | ConversationUpdatedEvent
  | ReadReceiptEvent
  | ConversationReadEvent
  | UnreadCountEvent
  | RealtimeErrorEvent
  | RealtimeReconnectEvent;

/**
 * Event listener callback
 */
export type RealtimeEventListener = (event: AnyRealtimeEvent) => void;

/**
 * Subscription configuration
 */
export interface RealtimeSubscriptionConfig {
  conversationId?: string;
  eventTypes?: RealtimeEventType[];
}
