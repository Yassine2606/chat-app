import { Message } from '../Models/PostgreSQL';

/**
 * Transform backend message to frontend-compatible format
 * Ensures consistent field naming and structure
 */
export function transformMessageForClient(dbMessage: any): any {
  if (!dbMessage) return null;

  // Convert Sequelize instance to plain object if needed
  const message = dbMessage.toJSON ? dbMessage.toJSON() : dbMessage;

  const createdAt = message.created_at || message.createdAt;
  const timestamp = createdAt ? new Date(createdAt).getTime() : Date.now();

  // Determine message status based on read receipts and delivery
  // Priority: read > delivered > sent
  let status = 'sent';
  
  if (message.readReceipts && message.readReceipts.length > 0) {
    // If any user has read it (excluding sender), it's "read"
    status = 'read';
  } else if (message.delivered_at) {
    // If message was delivered to recipient's device
    status = 'delivered';
  }
  // Otherwise remains 'sent'

  return {
    id: message.id,
    text: message.type === 'text' ? message.content : undefined,
    senderId: message.sender_id,
    senderName: message.sender?.name || 'Unknown',
    timestamp,
    status,
    type: message.type,
    mediaUrl: message.type !== 'text' ? message.content : undefined,
    readBy: message.readReceipts?.map((receipt: any) => ({
      userId: receipt.user_id,
      userName: receipt.user?.name || 'Unknown',
      readAt: new Date(receipt.read_at).getTime(),
    })) || [],
    replyTo: message.reply_to
      ? {
          messageId: message.reply_to.id,
          senderName: message.reply_to.sender?.name || 'Unknown',
          text: message.reply_to.content,
          type: message.reply_to.type,
        }
      : undefined,
  };
}
