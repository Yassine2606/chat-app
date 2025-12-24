/**
 * Frontend Read/Unread State Types
 * Matches backend ReadStateTypes.ts
 */

export interface ConversationReadState {
  conversationId: string;
  unreadCount: number;
  lastReadAt?: number | null;
}

export interface ReadReceiptPayload {
  messageId: string;
  conversationId: string;
  userId: string;
  userName: string;
  readAt: number;
}

export interface MessageReadState {
  count: number;
  readBy: Array<{
    userId: string;
    userName: string;
    readAt: number;
  }>;
}

export interface RealtimeReadEvent {
  type: 'read-receipt:new' | 'unread-count:updated' | 'total-unread:updated' | 'conversation:read';
  conversationId?: string;
  payload: any;
  timestamp: number;
}
