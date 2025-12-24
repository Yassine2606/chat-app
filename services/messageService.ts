import { Message, MessagePage } from '@/models';
import client from './client';

// Transform backend message to frontend message model
function transformBackendMessage(backendMsg: any): Message {
  // Backend now returns already-transformed messages with 'text' field
  // so we just need to map it directly
  return {
    id: backendMsg.id,
    text: backendMsg.text,
    senderId: backendMsg.senderId,
    senderName: backendMsg.senderName || 'Unknown',
    timestamp: backendMsg.timestamp,
    status: backendMsg.status || 'sent',
    type: backendMsg.type as 'text' | 'image' | 'audio',
    mediaUrl: backendMsg.mediaUrl,
    readBy: backendMsg.readBy || [],
    replyTo: backendMsg.replyTo,
  };
}

export const messageService = {
  // Fetch messages for a conversation (paginated)
  async getMessages(
    conversationId: string,
    limit: number = 30,
    cursor?: string
  ): Promise<MessagePage> {
    const response = await client.get(`/messages/${conversationId}`, {
      params: {
        limit,
        cursor,
      },
    });

    return {
      messages: response.data.messages.map(transformBackendMessage),
      cursor: response.data.nextCursor,
      hasMore: response.data.hasMore,
    };
  },

  // Send a text message
  async sendMessage(
    conversationId: string,
    text: string,
    replyToId?: string
  ): Promise<Message> {
    const response = await client.post('/messages', {
      conversation_id: conversationId,
      type: 'text',
      content: text,
      reply_to_message_id: replyToId,
    });
    return transformBackendMessage(response.data);
  },

  // Send an image message
  async sendImage(
    conversationId: string,
    imageUri: string,
    mimeType: string,
    replyToId?: string
  ): Promise<Message> {
    const formData = new FormData();
    formData.append('conversation_id', conversationId);
    formData.append('type', 'image');
    formData.append('content', imageUri);
    if (replyToId) {
      formData.append('reply_to_message_id', replyToId);
    }

    const response = await client.post('/messages', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return transformBackendMessage(response.data);
  },

  // Send an audio message
  async sendAudio(
    conversationId: string,
    audioUri: string,
    duration: number,
    replyToId?: string
  ): Promise<Message> {
    const formData = new FormData();
    formData.append('conversation_id', conversationId);
    formData.append('type', 'audio');
    formData.append('content', audioUri);
    if (replyToId) {
      formData.append('reply_to_message_id', replyToId);
    }

    const response = await client.post('/messages', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return transformBackendMessage(response.data);
  },

  // Delete a message
  async deleteMessage(conversationId: string, messageId: string): Promise<void> {
    await client.delete(`/messages/${messageId}`);
  },

  // Edit a message
  async editMessage(
    conversationId: string,
    messageId: string,
    text: string
  ): Promise<Message> {
    const response = await client.patch(`/messages/${messageId}`, {
      content: text,
    });
    return transformBackendMessage(response.data);
  },
};
