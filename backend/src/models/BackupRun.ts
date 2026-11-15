import { Schema, model, Types } from 'mongoose';

export type BackupTrigger = 'scheduled' | 'manual';
export type BackupStatus = 'running' | 'success' | 'partial' | 'failed';
export type DeliveryStatus = 'sent' | 'skipped' | 'failed';

export interface IBackupRun {
  trigger: BackupTrigger;
  triggeredBy?: Types.ObjectId;
  status: BackupStatus;
  startedAt: Date;
  finishedAt?: Date;
  fileName?: string;
  sizeBytes?: number;
  encrypted: boolean;
  /** Documents per collection in this backup. */
  counts: Record<string, number>;
  email: { status: DeliveryStatus; detail?: string };
  drive: { status: DeliveryStatus; detail?: string; fileId?: string };
  error?: string;
}

const delivery = {
  status: { type: String, enum: ['sent', 'skipped', 'failed'], default: 'skipped' },
  detail: { type: String },
};

/** One row per backup attempt (scheduled or by a super admin). Not itself part of backups. */
const BackupRunSchema = new Schema<IBackupRun>(
  {
    trigger: { type: String, enum: ['scheduled', 'manual'], required: true },
    triggeredBy: { type: Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['running', 'success', 'partial', 'failed'], default: 'running' },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date },
    fileName: { type: String },
    sizeBytes: { type: Number },
    encrypted: { type: Boolean, default: false },
    counts: { type: Schema.Types.Mixed, default: {} },
    email: delivery,
    drive: { ...delivery, fileId: { type: String } },
    error: { type: String },
  },
  { timestamps: true, collection: 'backupruns' }
);

export const BackupRun = model<IBackupRun>('BackupRun', BackupRunSchema);
