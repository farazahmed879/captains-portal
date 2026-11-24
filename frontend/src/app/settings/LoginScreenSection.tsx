'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button } from '../../components/ui';
import { fetchApi, uploadFile } from '../../lib/api';
import { confirmDialog, showToast } from '../../lib/alerts';
import { formatDate } from '../../lib/format';
import { ASSETS } from '../../constants';
import {
  LOGIN_IMAGE_ACCEPT,
  LOGIN_IMAGE_INFO_PATH,
  LOGIN_IMAGE_MIN_WIDTH,
  LOGIN_IMAGE_PATH,
  LOGIN_IMAGE_URL,
  prepareLoginPhoto,
  type LoginImageInfo,
  type PreparedPhoto,
} from '../../lib/appearance';
import styles from './settings.module.css';

const INFO_KEY = ['appearance', 'login-image'] as const;

interface InfoResponse {
  success: boolean;
  message?: string;
  loginImage?: LoginImageInfo;
}

/** The sign-in page's photo panel in miniature: the same crop, shading and headline. */
function PhotoPreview({ src, variant }: { src: string; variant: 'desktop' | 'phone' }) {
  return (
    <figure className={styles.photoFigure}>
      <div className={`${styles.photoFrame} ${variant === 'desktop' ? styles.photoDesktop : styles.photoPhone}`}>
        <img src={src} alt="" className={styles.photoImg} />
        <div className={styles.photoShade} />
        <div className={styles.photoText}>Every rupee of your squad, accounted for.</div>
      </div>
      <figcaption className={styles.photoCaption}>{variant === 'desktop' ? 'Computer' : 'Phone'}</figcaption>
    </figure>
  );
}

/** Settings → Login screen (admins): the photo everyone sees on the sign-in and register pages. */
export function LoginScreenSection() {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<(PreparedPhoto & { url: string }) | null>(null);
  const [preparing, setPreparing] = useState(false);

  const { data } = useQuery({
    queryKey: INFO_KEY,
    queryFn: () => fetchApi<InfoResponse>(LOGIN_IMAGE_INFO_PATH),
  });
  const info = data?.loginImage;

  // Free the local preview when it is replaced or the section closes.
  useEffect(() => {
    if (!draft) return;
    return () => URL.revokeObjectURL(draft.url);
  }, [draft]);

  const onResult = (res: InfoResponse, done: string) => {
    if (!res.success || !res.loginImage) {
      showToast.error(res.message || 'Could not update the login photo.');
      return;
    }
    queryClient.setQueryData(INFO_KEY, res);
    setDraft(null);
    showToast.success(done);
  };

  const save = useMutation({
    mutationFn: (blob: Blob) => uploadFile<InfoResponse>(LOGIN_IMAGE_PATH, blob),
    onSuccess: (res) => onResult(res, 'Login photo updated.'),
    onError: () => showToast.error('Could not upload the photo. Check your connection and try again.'),
  });

  const reset = useMutation({
    mutationFn: () => fetchApi<InfoResponse>(LOGIN_IMAGE_PATH, { method: 'DELETE' }),
    onSuccess: (res) => onResult(res, 'Back to the built-in photo.'),
  });

  const choose = async (file?: File) => {
    if (!file) return;
    setPreparing(true);
    try {
      const prepared = await prepareLoginPhoto(file);
      setDraft({ ...prepared, url: URL.createObjectURL(prepared.blob) });
    } catch (err: any) {
      showToast.error(err?.message || 'That photo could not be used.');
    } finally {
      setPreparing(false);
      if (fileRef.current) fileRef.current.value = ''; // allow choosing the same file again
    }
  };

  const confirmReset = async () => {
    const ok = await confirmDialog({
      title: 'Use the built-in photo?',
      text: 'Your uploaded photo will be removed from the sign-in page.',
      confirmButtonText: 'Use built-in photo',
    });
    if (ok) reset.mutate();
  };

  // What the previews show: the unsaved choice, else what the sign-in page shows now.
  const currentSrc = info?.custom ? `${LOGIN_IMAGE_URL}?v=${encodeURIComponent(info.updatedAt || '')}` : ASSETS.CRICKET_HERO;
  const previewSrc = draft?.url || currentSrc;
  const busy = preparing || save.isPending || reset.isPending;

  return (
    <section className={styles.card}>
      <div className={styles.cardHeadRow}>
        <div>
          <h2 className={styles.cardTitle}>Sign-in photo</h2>
          <p className={styles.cardHint}>
            Shown to everyone on the sign-in and register pages. Wide photos work best; keep the main subject near the middle.
          </p>
        </div>
        {draft ? (
          <Badge variant="warning">Not saved yet</Badge>
        ) : info?.custom ? (
          <Badge variant="success">Custom</Badge>
        ) : (
          <Badge variant="secondary">Built-in</Badge>
        )}
      </div>

      <div className={styles.photoPreviews}>
        <PhotoPreview src={previewSrc} variant="desktop" />
        <PhotoPreview src={previewSrc} variant="phone" />
      </div>

      {draft?.small && (
        <p className={styles.photoWarn}>
          This photo is under {LOGIN_IMAGE_MIN_WIDTH}px wide, so it may look blurry on big screens.
        </p>
      )}
      {!draft && info?.custom && info.updatedAt && (
        <p className={styles.cardHint}>Uploaded {formatDate(info.updatedAt)}.</p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept={LOGIN_IMAGE_ACCEPT}
        hidden
        onChange={(e) => choose(e.target.files?.[0])}
      />

      <div className={styles.actions}>
        {draft ? (
          <>
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={save.isPending}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
              Choose another
            </Button>
            <Button variant="primary" onClick={() => save.mutate(draft.blob)} loading={save.isPending}>
              Save photo
            </Button>
          </>
        ) : (
          <>
            {info?.custom && (
              <Button variant="secondary" onClick={confirmReset} loading={reset.isPending} disabled={busy}>
                Use built-in photo
              </Button>
            )}
            <Button variant="primary" onClick={() => fileRef.current?.click()} loading={preparing} disabled={busy}>
              {info?.custom ? 'Change photo' : 'Upload a photo'}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
