'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Modal, Badge } from './ui';
import { fetchApi } from '../lib/api';
import { showToast, confirmDialog } from '../lib/alerts';
import { PASSWORD_MIN_LENGTH } from '../constants';

interface LoginStatus {
  success: boolean;
  enabled: boolean;
  phone: string | null;
  mustChangePassword: boolean;
  message?: string;
}

const loginKey = (playerId: string) => ['players', playerId, 'login'] as const;

/** Readable random password (no look-alike characters) the captain can pass on to the player. */
const generatePassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
};

/**
 * Player page (staff only): lets a captain / treasurer give this player a sign-in. The player signs in
 * with the phone on their record and sees only their own ledger; they must choose their own
 * password after the first sign-in.
 */
export const PlayerLoginCard: React.FC<{ playerId: string; hasPhone: boolean }> = ({ playerId, hasPhone }) => {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const statusQuery = useQuery({
    queryKey: loginKey(playerId),
    queryFn: () => fetchApi<LoginStatus>(`/players/${playerId}/login`),
    enabled: !!playerId,
  });
  const status = statusQuery.data?.success ? statusQuery.data : null;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string }>({ defaultValues: { password: '' } });

  const openForm = () => {
    reset({ password: '' });
    setIsFormOpen(true);
  };

  const onSubmit = async ({ password }: { password: string }) => {
    const res = await fetchApi<LoginStatus>(`/players/${playerId}/login`, {
      method: 'PUT',
      body: JSON.stringify({ password }),
    });
    if (!res.success) {
      showToast.error(res.message || 'Could not save the sign-in.');
      return;
    }
    queryClient.setQueryData(loginKey(playerId), res);
    setIsFormOpen(false);
    showToast.success(
      status?.enabled
        ? 'Password reset. Share the new password with the player.'
        : 'Sign-in enabled. Share the phone number and password with the player.'
    );
  };

  const turnOff = async () => {
    const ok = await confirmDialog({
      title: 'Turn off sign-in?',
      text: 'The player will be signed out and can no longer see their ledger. Their records stay as they are.',
      confirmButtonText: 'Turn off',
      isDanger: true,
    });
    if (!ok) return;
    const res = await fetchApi<LoginStatus>(`/players/${playerId}/login`, { method: 'DELETE' });
    if (!res.success) {
      showToast.error(res.message || 'Could not turn off the sign-in.');
      return;
    }
    queryClient.setQueryData(loginKey(playerId), res);
    showToast.success('Sign-in turned off.');
  };

  if (!status) return null;

  return (
    <>
      <section className="player-login-card">
        <div className="player-login-text">
          <div className="player-login-title">
            Player sign-in{' '}
            <Badge variant={status.enabled ? 'success' : 'secondary'}>{status.enabled ? 'On' : 'Off'}</Badge>
          </div>
          <div className="player-login-hint">
            {status.enabled
              ? `Signs in with ${status.phone} and sees only this ledger.${
                  status.mustChangePassword ? ' Still needs to choose their own password.' : ''
                }`
              : hasPhone
              ? 'Let this player sign in with their phone number to see their own ledger.'
              : "Add the player's phone number first; they sign in with it."}
          </div>
        </div>
        <div className="player-login-actions">
          {status.enabled ? (
            <>
              <Button variant="secondary" size="sm" onClick={openForm}>
                Reset password
              </Button>
              <Button variant="secondary" size="sm" onClick={turnOff}>
                Turn off
              </Button>
            </>
          ) : (
            <Button variant="primary" size="sm" onClick={openForm} disabled={!hasPhone}>
              Enable sign-in
            </Button>
          )}
        </div>
      </section>

      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={status.enabled ? 'Reset player password' : 'Enable player sign-in'}
        subtitle={`The player signs in with ${status.phone || 'their phone number'}.`}
        maxWidth="480px"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsFormOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit(onSubmit)} loading={isSubmitting}>
              {status.enabled ? 'Reset password' : 'Enable sign-in'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="form-stack">
          <Input
            label="First password"
            type="text"
            autoComplete="off"
            helperText="Share it with the player. They will be asked to choose their own after signing in."
            error={errors.password?.message}
            {...register('password', {
              required: 'Enter a password.',
              minLength: { value: PASSWORD_MIN_LENGTH, message: `At least ${PASSWORD_MIN_LENGTH} characters.` },
            })}
          />
          <div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setValue('password', generatePassword(), { shouldValidate: true })}
            >
              Generate a password
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
