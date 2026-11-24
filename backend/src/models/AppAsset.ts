import { Schema, model, Types } from 'mongoose';

export interface IAppAsset {
  /** What the file is for, e.g. 'login-image'. One document per key. */
  key: string;
  data: Buffer;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  size: number;
  updatedBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

/** App-wide files uploaded by an admin (not per club): the sign-in page photo. Included in backups. */
const AppAssetSchema = new Schema<IAppAsset>(
  {
    key: { type: String, required: true, unique: true },
    data: { type: Buffer, required: true },
    contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    size: { type: Number, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'appassets' }
);

export const AppAsset = model<IAppAsset>('AppAsset', AppAssetSchema);
