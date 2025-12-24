export interface Chat {
  id: string;
  participantId: string;
  participantName: string;
  participantAvatar?: string;
  lastMessage?: string;
  lastMessageTimestamp?: number;
  unreadCount: number;
  isRead?: boolean; // Track explicit read state
}
