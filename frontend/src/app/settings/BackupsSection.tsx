'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, DataTable } from '../../components/ui';
import { getBackupColumns, type BackupRunRow } from '../../columns';
import { fetchApi, downloadFile } from '../../lib/api';
import { showToast } from '../../lib/alerts';
import styles from './settings.module.css';

interface BackupOverview {
  success: boolean;
  message?: string;
  settings: {
    schedule: string;
    timezone: string;
    scheduleEnabled: boolean;
    encrypted: boolean;
    email: { configured: boolean; to: string | null };
    drive: { configured: boolean };
    keepFiles: number;
  };
  runs: BackupRunRow[];
}

const BACKUPS_KEY = ['backups'] as const;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "0 2 * * 0" -> "Every Sunday at 2:00 AM"; anything more unusual is shown as written. */
const describeSchedule = (cron: string) => {
  const m = /^(\d{1,2}) (\d{1,2}) \* \* ([0-6])$/.exec(cron.trim());
  if (!m) return `Cron: ${cron}`;
  const [, min, hour, dow] = m.map(Number) as unknown as number[];
  const h = hour % 12 || 12;
  return `Every ${WEEKDAYS[dow]} at ${h}:${String(min).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
};

/** Settings → Backups (super admin only): weekly schedule, destinations, back up now, history. */
export function BackupsSection() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: BACKUPS_KEY,
    queryFn: () => fetchApi<BackupOverview>('/backups'),
  });
  const data = query.data?.success ? query.data : null;

  const backupNow = useMutation({
    mutationFn: () => fetchApi<{ success: boolean; message?: string; run?: BackupRunRow }>('/backups', { method: 'POST' }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: BACKUPS_KEY });
      if (!res.success) {
        showToast.error(res.message || 'Backup failed.');
      } else if (res.run?.status === 'partial') {
        showToast.warning('Backup made, but it could not be sent everywhere. See the history below.');
      } else {
        showToast.success('Backup made.');
      }
    },
    onError: () => showToast.error('Backup failed.'),
  });

  const download = async (run: BackupRunRow) => {
    try {
      await downloadFile(`/backups/${run._id}/download`, run.fileName || 'backup');
    } catch (err: any) {
      showToast.error(err?.message || 'Download failed.');
    }
  };

  if (query.isLoading) return <section className={styles.card}>Loading…</section>;
  if (!data) {
    return (
      <section className={styles.card}>
        <p className={styles.cardHint}>{query.data?.message || 'Could not load backups.'}</p>
      </section>
    );
  }
  const { settings, runs } = data;

  return (
    <>
      <section className={`${styles.card} ${styles.rowCard}`}>
        <div>
          <h2 className={styles.cardTitle}>Back up now</h2>
          <p className={styles.cardHint}>
            Saves the whole database to a file and sends it to every destination that is set up.
          </p>
        </div>
        <Button variant="primary" loading={backupNow.isPending} onClick={() => backupNow.mutate()}>
          Back up now
        </Button>
      </section>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Setup</h2>
        <p className={styles.cardHint}>Destinations and the passphrase are set in the server’s .env file.</p>
        <dl className={styles.facts}>
          <div>
            <dt>Weekly backup</dt>
            <dd>
              {settings.scheduleEnabled ? describeSchedule(settings.schedule) : 'Off'}
              <span className={styles.muted}> · {settings.timezone}</span>
            </dd>
          </div>
          <div>
            <dt>Encryption</dt>
            <dd>
              {settings.encrypted ? (
                <Badge variant="success">On</Badge>
              ) : (
                <span className={styles.warnText}>Off: set BACKUP_ENCRYPTION_KEY</span>
              )}
            </dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{settings.email.configured ? settings.email.to : <span className={styles.muted}>Not set up</span>}</dd>
          </div>
          <div>
            <dt>Google Drive</dt>
            <dd>{settings.drive.configured ? 'Set up' : <span className={styles.muted}>Not set up</span>}</dd>
          </div>
        </dl>
        {!settings.email.configured && !settings.drive.configured && (
          <p className={`${styles.cardHint} ${styles.warnText}`} style={{ marginTop: 14 }}>
            No destination is set up yet, so backups are only kept on the server (last {settings.keepFiles}).
          </p>
        )}
      </section>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>History</h2>
        <p className={styles.cardHint}>The server keeps the last {settings.keepFiles} files for download.</p>
        <div style={{ marginTop: 12 }}>
          <DataTable
            data={runs}
            keyExtractor={(r) => r._id}
            columns={getBackupColumns({ onDownload: download })}
            emptyMessage="No backups yet."
          />
        </div>
      </section>
    </>
  );
}
