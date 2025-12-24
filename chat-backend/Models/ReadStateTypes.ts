/**
 * Read/Unread State Type Definitions
 * Shared types for read state management across the backend
 */

/**
 * Represents the read state for a user in a conversation
 */
export interface ConversationReadStateData {
  conversationId: string;
  userId: string;
  lastReadMessageId: string | null;
  lastReadAt: number | null;
  unreadCount: number;
}

/**
 * Read receipt - tracks when a specific user read a specific message
 */
export interface ReadReceiptData {
  messageId: string;
  userId: string;
  userName: string;
  readAt: number;
}

/**
 * Message read state embedded in message response
 */
export interface MessageReadState {
  count: number;
  readBy: ReadReceiptData[];
}

/**
 * Realtime event payloads
 */
export namespace RealtimeEvents {
  /**
   * New message event
   */
  export interface NewMessage {
    type: 'message:new';
    conversationId: string;
    payload: any;
    timestamp: number;
  }

  /**
   * Message status update
   */
  export interface MessageStatus {
    type: 'message:status';
    conversationId: string;
    payload: {
      messageId: string;
      status: string;
    };
    timestamp: number;
  }

  /**
   * New read receipt
   */
  export interface ReadReceipt {
    type: 'read-receipt:new';
    conversationId: string;
    payload: ReadReceiptData;
    timestamp: number;
  }

  /**
   * Unread count update for a conversation
   */
  export interface UnreadCountUpdate {
    type: 'unread-count:updated';
    conversationId: string;
    payload: {
      conversationId: string;
      unreadCount: number;
    };
    timestamp: number;
  }

  /**
   * Total unread count update for user
   */
  export interface TotalUnreadUpdate {
    type: 'total-unread:updated';
    payload: {
      totalUnread: number;
    };
    timestamp: number;
  }

  /**
   * Conversation marked as read
   */
  export interface ConversationRead {
    type: 'conversation:read';
    conversationId: string;
    payload: {
      conversationId: string;
      userId: string;
      userName: string;
      readAt: number;
    };
    timestamp: number;
  }

  /**
   * Union of all realtime events
   */
  export type AnyEvent = NewMessage | MessageStatus | ReadReceipt | UnreadCountUpdate | TotalUnreadUpdate | ConversationRead;
}

/**
 * API Response types
 */
export namespace APIResponses {
  /**
   * Read acknowledgment response
   */
  export interface ReadAcknowledgment {
    success: true;
    readAt: number;
  }

  /**
   * Conversation read response
   */
  export interface ConversationReadResponse {
    success: true;
    markedAsRead: number;
  }

  /**
   * Unread count response
   */
  export interface UnreadCountResponse {
    success: true;
    totalUnread?: number;
    unreadCounts?: Array<{
      conversationId: string;
      unreadCount: number;
      lastReadAt: number | null;
    }>;
    conversationId?: string;
    unreadCount?: number;
  }

  /**
   * Error response
   */
  export interface ErrorResponse {
    error: string;
  }
}

/**
 * Read/Unread flow state transitions
 */
export enum ReadStateTransition {
  /**
   * Message created - unread for recipients
   */
  MESSAGE_CREATED = 'message:created',

  /**
   * Message delivered to client
   */
  MESSAGE_DELIVERED = 'message:delivered',

  /**
   * Single message marked as read
   */
  MESSAGE_READ = 'message:read',

  /**
   * Entire conversation marked as read
   */
  CONVERSATION_READ = 'conversation:read',

  /**
   * Unread count recalculated (consistency check)
   */
  UNREAD_RECALCULATED = 'unread:recalculated',
}
