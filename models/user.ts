/**
 * User service response types
 */
export interface UsersResponse {
  users: Array<{
    id: string;
    email: string;
    name: string;
  }>;
  count: number;
}

/**
 * Read receipt structure for messages
 */
export interface ReadReceipt {
  userId: string;
  userName: string;
  userAvatar?: string;
  readAt: number;
}

/**
 * Read receipt response from backend
 */
export interface ReadReceiptResponse {
  count: number;
  readBy: ReadReceipt[];
}
