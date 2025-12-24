import { DataTypes, Model } from 'sequelize';
import sequelize from '../../Configs/PostgresInit';

export class ConversationReadState extends Model {
  public id!: string;
  public conversation_id!: string;
  public user_id!: string;
  public last_read_message_id!: string | null;
  public last_read_at!: Date;
  public unread_count!: number;
  public created_at!: Date;
  public updated_at!: Date;
}

ConversationReadState.init(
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
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    last_read_message_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'messages', key: 'id' },
      onDelete: 'SET NULL',
    },
    last_read_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    unread_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
  },
  {
    sequelize,
    tableName: 'conversation_read_states',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['conversation_id', 'user_id'],
        name: 'idx_conversation_user_read_state',
      },
      {
        fields: ['user_id'],
        name: 'idx_user_read_state',
      },
      {
        fields: ['conversation_id'],
        name: 'idx_conversation_read_state',
      },
    ],
  }
);

export default ConversationReadState;
