export interface Message {
  id: string;
  text?: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  timestamp: number;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  type: 'text' | 'image' | 'audio' | 'system';

  // Media fields
  mediaUrl?: string;
  mediaSize?: number;
  mediaDuration?: number; // for audio/video
  mediaThumbnail?: string;
  uploadProgress?: number; // 0-100 for file uploads

  // Reply context
  replyTo?: {
    messageId: string;
    senderName: string;
    text?: string;
    type: 'text' | 'image' | 'audio' | 'system';
  };

  // Read receipts
  readBy?: Array<{
    userId: string;
    userName: string;
    userAvatar?: string;
    readAt: number;
  }>;

  // UI state (not persisted)
  isOptimistic?: boolean;
}

export interface MessageGroup {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  timestamp: number;
  messages: Message[];
  isConsecutive: boolean;
  isLastConsecutive: boolean;
  isFirstConsecutive: boolean;
}

export interface MessagePage {
  messages: Message[];
  cursor?: string;
  hasMore: boolean;
}
