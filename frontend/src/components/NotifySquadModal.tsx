'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Checkbox, Modal, Textarea, SegmentedTabs, Badge } from './ui';
import { fetchApi } from '../lib/api';
import { showToast } from '../lib/alerts';
import { formatCurrency, formatDateWithDay } from '../lib/format';
import { whatsAppLink } from '../lib/whatsapp';

type Kind = 'fee_reminder' | 'message';

interface SquadPayment {
  playerId?: { _id: string; name: string; phone?: string } | null;
  feeAssigned?: number;
  feePaid?: number;
}

interface NotifySquadModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: { _id: string; opponentTeam: string; matchDate: string };
  payments: SquadPayment[];
}

interface Result {
  playerId: string;
  name: string;
  phone: string | null;
  due: number;
  inApp: boolean;
  devices: number;
}

interface FormValues {
  kind: Kind;
  message: string;
  playerIds: string[];
}

const KIND_TABS = [
  { value: 'fee_reminder' as const, label: 'Fee reminder' },
  { value: 'message' as const, label: 'Message' },
];

/**
 * Match page (staff): notify the squad. Players with a sign-in get it in the app (and on their phone
 * if they turned notifications on); for everyone else a WhatsApp button opens a ready-made message.
 */
export const NotifySquadModal: React.FC<NotifySquadModalProps> = ({ isOpen, onClose, match, payments }) => {
  const [results, setResults] = useState<Result[] | null>(null);

  const squad = useMemo(
    () =>
      payments
        .filter((p) => p.playerId)
        .map((p) => ({
          id: p.playerId!._id,
          name: p.playerId!.name,
          phone: p.playerId!.phone || null,
          due: Math.max(0, (p.feeAssigned || 0) - (p.feePaid || 0)),
        }))
        .sort((a, b) => b.due - a.due || a.name.localeCompare(b.name)),
    [payments]
  );

  const defaultsFor = (kind: Kind): FormValues => ({
    kind,
    message: '',
    playerIds: squad.filter((p) => kind === 'message' || p.due > 0).map((p) => p.id),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ defaultValues: defaultsFor('fee_reminder') });

  useEffect(() => {
    if (isOpen) {
      setResults(null);
      reset(defaultsFor('fee_reminder'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const kind = watch('kind');
  const selected = watch('playerIds');
  const message = watch('message');
  const when = formatDateWithDay(match.matchDate);

  const switchKind = (k: Kind) => reset({ ...defaultsFor(k), message });
  const toggle = (id: string) =>
    setValue('playerIds', selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id], {
      shouldValidate: true,
    });

  /** Text for the WhatsApp fallback, matching what the app notification says. */
  const whatsAppText = (r: Result) =>
    kind === 'message'
      ? `Hi ${r.name}, ${message.trim()} (Match vs ${match.opponentTeam}, ${when})`
      : r.due > 0
      ? `Hi ${r.name}, ${formatCurrency(r.due)} is still due for our match vs ${match.opponentTeam} on ${when}. Please pay the captain. Thanks!`
      : `Hi ${r.name}, your fee for the match vs ${match.opponentTeam} on ${when} is cleared. Thanks!`;

  const send = async (values: FormValues) => {
    const res = await fetchApi<{ success: boolean; message?: string; results?: Result[] }>(`/matches/${match._id}/notify`, {
      method: 'POST',
      body: JSON.stringify({ kind: values.kind, playerIds: values.playerIds, message: values.message.trim() || undefined }),
    });
    if (!res.success || !res.results) {
      showToast.error(res.message || 'Could not send.');
      return;
    }
    setResults(res.results);
    const inApp = res.results.filter((r) => r.inApp).length;
    showToast.success(`Sent in the app to ${inApp} of ${res.results.length}.`);
  };

  const outsideApp = results?.filter((r) => !r.inApp) || [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={results ? 'Sent' : 'Notify players'}
      subtitle={`Match vs ${match.opponentTeam} · ${when}`}
      maxWidth="520px"
      footer={
        results ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit(send)} loading={isSubmitting} disabled={selected.length === 0}>
              Send to {selected.length}
            </Button>
          </>
        )
      }
    >
      {results ? (
        <div className="notify-results">
          <p className="notify-hint">
            {outsideApp.length === 0
              ? 'Everyone got it in the app.'
              : `${outsideApp.length} ${outsideApp.length === 1 ? 'player has' : 'players have'} no app sign-in. Send it on WhatsApp:`}
          </p>
          <ul className="notify-list">
            {results.map((r) => {
              const wa = r.inApp ? null : whatsAppLink(r.phone, whatsAppText(r));
              return (
                <li key={r.playerId} className="notify-row">
                  <span className="notify-name">
                    {r.name}
                    {r.due > 0 && <span className="notify-due">{formatCurrency(r.due)} due</span>}
                  </span>
                  {r.inApp ? (
                    <Badge variant="success">{r.devices > 0 ? 'In app + phone' : 'In app'}</Badge>
                  ) : wa ? (
                    <a className="btn btn-secondary btn-sm notify-wa" href={wa} target="_blank" rel="noopener noreferrer">
                      WhatsApp
                    </a>
                  ) : (
                    <span className="notify-muted">No phone number</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <form onSubmit={handleSubmit(send)} className="form-stack">
          <SegmentedTabs tabs={KIND_TABS} value={kind} onChange={switchKind} />

          {kind === 'fee_reminder' ? (
            <p className="notify-hint">
              Each player gets their own amount due for this match. Players who owe are ticked.
            </p>
          ) : (
            <Textarea
              label="Message"
              required
              rows={3}
              maxLength={500}
              placeholder="e.g. Reach the ground by 8:30. Bring white kit."
              error={errors.message?.message}
              {...register('message', {
                validate: (v, all) => all.kind !== 'message' || !!v.trim() || 'Write the message to send.',
              })}
            />
          )}

          <div>
            <div className="notify-list-head">
              <span>Squad ({squad.length})</span>
              <button
                type="button"
                className="notify-link"
                onClick={() => setValue('playerIds', selected.length === squad.length ? [] : squad.map((p) => p.id))}
              >
                {selected.length === squad.length ? 'Clear all' : 'Select all'}
              </button>
            </div>
            {squad.length === 0 ? (
              <p className="notify-muted">Nobody is in this squad yet.</p>
            ) : (
              <ul className="notify-list">
                {squad.map((p) => (
                  <li key={p.id} className="notify-row">
                    <Checkbox
                      label={p.name}
                      checked={selected.includes(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                    <span className={p.due > 0 ? 'notify-due' : 'notify-muted'}>
                      {p.due > 0 ? `${formatCurrency(p.due)} due` : 'Paid'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
};
