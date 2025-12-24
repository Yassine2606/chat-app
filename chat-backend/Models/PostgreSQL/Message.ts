import { DataTypes, Model } from 'sequelize';
import sequelize from '../../Configs/PostgresInit';

export class Message extends Model {
  public id!: string;
  public conversation_id!: string;
  public sender_id!: string;
  public type!: 'text' | 'image' | 'audio';
  public content!: string;
  public reply_to_message_id!: string | null;
  public created_at!: Date;
  public updated_at!: Date;
}

Message.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    conversation_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'conversations', key: 'id' },
      onDelete: 'CASCADE',
    },
    sender_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    type: {
      type: DataTypes.ENUM('text', 'image', 'audio'),
      defaultValue: 'text',
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    reply_to_message_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'messages', key: 'id' },
      onDelete: 'SET NULL',
    },
  },
  {
    sequelize,
    tableName: 'messages',
    timestamps: true,
    underscored: true,
  }
);

export default Message;
