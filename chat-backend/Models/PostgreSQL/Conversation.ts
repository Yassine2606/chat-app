import { DataTypes, Model } from 'sequelize';
import sequelize from '../../Configs/PostgresInit';

export class Conversation extends Model {
  public id!: string;
  public user1_id!: string;
  public user2_id!: string;
  public created_at!: Date;
  public updated_at!: Date;
}

Conversation.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user1_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    user2_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
  },
  {
    sequelize,
    tableName: 'conversations',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: [sequelize.literal('LEAST(user1_id, user2_id)'), sequelize.literal('GREATEST(user1_id, user2_id)')],
      },
    ],
  }
);

export default Conversation;
