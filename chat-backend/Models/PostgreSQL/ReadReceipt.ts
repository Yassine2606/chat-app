import { DataTypes, Model } from 'sequelize';
import sequelize from '../../Configs/PostgresInit';
import User from './User';

export class ReadReceipt extends Model {
  public id!: string;
  public message_id!: string;
  public user_id!: string;
  public read_at!: Date;
  public created_at!: Date;

  // Associations
  public user?: User;
}

ReadReceipt.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    message_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'messages', key: 'id' },
      onDelete: 'CASCADE',
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'read_receipts',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['message_id', 'user_id'],
      },
    ],
  }
);

export default ReadReceipt;
