import User from './User';
import Conversation from './Conversation';
import Message from './Message';
import MessageAttachment from './MessageAttachment';
import ReadReceipt from './ReadReceipt';
import ConversationReadState from './ConversationReadState';

// User ↔ Conversation relationships
User.hasMany(Conversation, {
  foreignKey: 'user1_id',
  as: 'conversations_as_user1',
});

User.hasMany(Conversation, {
  foreignKey: 'user2_id',
  as: 'conversations_as_user2',
});

// Conversation ↔ User relationships
Conversation.belongsTo(User, {
  foreignKey: 'user1_id',
  as: 'user1',
});

Conversation.belongsTo(User, {
  foreignKey: 'user2_id',
  as: 'user2',
});

// Message ↔ Conversation
Conversation.hasMany(Message, {
  foreignKey: 'conversation_id',
  as: 'messages',
});

Message.belongsTo(Conversation, {
  foreignKey: 'conversation_id',
  as: 'conversation',
});

// Message ↔ Sender (User)
User.hasMany(Message, {
  foreignKey: 'sender_id',
  as: 'messages',
});

Message.belongsTo(User, {
  foreignKey: 'sender_id',
  as: 'sender',
});

// Message ↔ Reply (self-reference)
Message.hasMany(Message, {
  foreignKey: 'reply_to_message_id',
  as: 'replies',
});

Message.belongsTo(Message, {
  foreignKey: 'reply_to_message_id',
  as: 'reply_to',
});

// Message ↔ MessageAttachment
Message.hasMany(MessageAttachment, {
  foreignKey: 'message_id',
  as: 'attachments',
});

MessageAttachment.belongsTo(Message, {
  foreignKey: 'message_id',
  as: 'message',
});

// Message ↔ ReadReceipt
Message.hasMany(ReadReceipt, {
  foreignKey: 'message_id',
  as: 'readReceipts',
});

ReadReceipt.belongsTo(Message, {
  foreignKey: 'message_id',
  as: 'message',
});

// User ↔ ReadReceipt
User.hasMany(ReadReceipt, {
  foreignKey: 'user_id',
  as: 'readReceipts',
});

ReadReceipt.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

// Conversation ↔ ConversationReadState
Conversation.hasMany(ConversationReadState, {
  foreignKey: 'conversation_id',
  as: 'readStates',
});

ConversationReadState.belongsTo(Conversation, {
  foreignKey: 'conversation_id',
  as: 'conversation',
});

// User ↔ ConversationReadState
User.hasMany(ConversationReadState, {
  foreignKey: 'user_id',
  as: 'conversationReadStates',
});

ConversationReadState.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

// ConversationReadState ↔ Last read message
ConversationReadState.belongsTo(Message, {
  foreignKey: 'last_read_message_id',
  as: 'lastReadMessage',
});

export { User, Conversation, Message, MessageAttachment, ReadReceipt, ConversationReadState };
