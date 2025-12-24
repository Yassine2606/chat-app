import { DataTypes, Model } from 'sequelize';
import sequelize from '../../Configs/PostgresInit';

export class MessageAttachment extends Model {
  public id!: string;
  public message_id!: string;
  public url!: string;
  public mime_type!: string;
  public size!: number;
  public created_at!: Date;
}

MessageAttachment.init(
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
    url: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    mime_type: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    size: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'message_attachments',
    timestamps: true,
    underscored: true,
    updatedAt: false,
  }
);

export default MessageAttachment;
