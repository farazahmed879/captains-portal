import { Schema, model, Types } from 'mongoose';

export type NotificationType = 'match_added' | 'fee_reminder' | 'message';

export interface INotification {
  tenantId: Types.ObjectId;
  /** Recipient account. */
  userId: Types.ObjectId;
  playerId?: Types.ObjectId;
  matchId?: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  /** Where tapping it goes (a page the recipient is allowed to open). */
  link?: string;
  readAt?: Date | null;
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Player' },
    matchId: { type: Schema.Types.ObjectId, ref: 'Match' },
    type: { type: String, enum: ['match_added', 'fee_reminder', 'message'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String },
    readAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, readAt: 1 });
// Old notifications clean themselves up after 90 days.
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const Notification = model<INotification>('Notification', NotificationSchema);
