import React from 'react';
import { Badge, Button } from '../components/ui';
import type { Column } from '../components/ui/DataTable';
import type { BadgeVariant } from '../components/ui/Badge';
import { formatDateWithDay } from '../lib/format';

export interface BackupRunRow {
  _id: string;
  trigger: 'scheduled' | 'manual';
  status: 'running' | 'success' | 'partial' | 'failed';
  startedAt: string;
  fileName?: string;
  sizeBytes?: number;
  encrypted: boolean;
  counts?: Record<string, number>;
  email?: { status: 'sent' | 'skipped' | 'failed'; detail?: string };
  drive?: { status: 'sent' | 'skipped' | 'failed'; detail?: string };
  error?: string;
  fileAvailable: boolean;
}

const STATUS_VARIANT: Record<BackupRunRow['status'], BadgeVariant> = {
  success: 'success',
  partial: 'warning',
  failed: 'danger',
  running: 'secondary',
};
const STATUS_LABEL: Record<BackupRunRow['status'], string> = {
  success: 'Done',
  partial: 'Partly sent',
  failed: 'Failed',
  running: 'Running',
};
const DELIVERY_LABEL = { sent: 'Sent', skipped: 'Off', failed: 'Failed' } as const;

const size = (n?: number) =>
  !n ? '—' : n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const time = (iso: string) =>
  `${formatDateWithDay(iso)}, ${new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

const delivery = (d?: BackupRunRow['email']) =>
  d ? (
    <span
      title={d.detail}
      style={{ color: d.status === 'failed' ? 'var(--accent-rose)' : d.status === 'sent' ? 'var(--text-primary)' : 'var(--text-muted)' }}
    >
      {DELIVERY_LABEL[d.status]}
    </span>
  ) : (
    '—'
  );

/** Settings → Backups history. Without onDownload (admins) there is no download column. */
export const getBackupColumns = ({ onDownload }: { onDownload?: (run: BackupRunRow) => void }): Column<BackupRunRow>[] => {
  const columns: Column<BackupRunRow>[] = [
  {
    header: 'When',
    render: (r) => (
      <div>
        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{time(r.startedAt)}</div>
        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
          {r.trigger === 'scheduled' ? 'Scheduled' : 'Manual'}
          {r.encrypted ? ' · encrypted' : ' · not encrypted'}
        </div>
      </div>
    ),
  },
  {
    header: 'Status',
    render: (r) => (
      <Badge variant={STATUS_VARIANT[r.status]} title={r.error}>
        {STATUS_LABEL[r.status]}
      </Badge>
    ),
  },
  {
    header: 'Records',
    align: 'right',
    mobile: 'hidden',
    render: (r) => (r.counts ? Object.values(r.counts).reduce((a, b) => a + b, 0).toLocaleString('en-US') : '—'),
  },
  { header: 'Size', align: 'right', render: (r) => size(r.sizeBytes) },
  { header: 'Email', render: (r) => delivery(r.email) },
  { header: 'Drive', render: (r) => delivery(r.drive) },
  ];
  if (!onDownload) return columns;
  columns.push({
    header: 'Actions',
    align: 'right',
    render: (r) =>
      r.fileAvailable ? (
        <Button variant="secondary" size="sm" onClick={() => onDownload(r)}>
          Download
        </Button>
      ) : (
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Not on server</span>
      ),
  });
  return columns;
};
