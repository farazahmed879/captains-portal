'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Modal } from './Modal';
import { Input, Select, Button, Alert, Checkbox } from './ui';
import { showToast } from '../lib/alerts';
import { fetchApi } from '../lib/api';
import { PLAYER_ROLE_OPTIONS, PlayerRole, PASSWORD_MIN_LENGTH } from '../constants';
import { RegisterPlayerFormValues } from '../types';

/** Optional sign-in for the new player (phone + a first password they must change). */
type FormValues = RegisterPlayerFormValues & { allowSignIn: boolean; loginPassword: string };

interface RegisterPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const RegisterPlayerModal: React.FC<RegisterPlayerModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      allowSignIn: false,
      loginPassword: '',
      name: '',
      phone: '',
      email: '',
      role: PlayerRole.ALL_ROUNDER,
      jerseyNumber: '',
      notes: '',
    },
  });

  const handleClose = () => {
    reset();
    setServerError(null);
    onClose();
  };

  const allowSignIn = watch('allowSignIn');

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const payload = {
        name: values.name,
        phone: values.phone || undefined,
        email: values.email || undefined,
        role: values.role,
        jerseyNumber: values.jerseyNumber === '' ? undefined : Number(values.jerseyNumber),
        notes: values.notes || undefined,
      };

      const res = await fetchApi<{ success: boolean; player?: { _id?: string; id?: string } }>('/players', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        const playerId = res.player?._id || res.player?.id;
        if (values.allowSignIn && playerId) {
          const login = await fetchApi<{ success: boolean; message?: string }>(`/players/${playerId}/login`, {
            method: 'PUT',
            body: JSON.stringify({ password: values.loginPassword }),
          });
          if (login.success) {
            showToast.success('Player saved and can sign in. Share the phone number and password with them.');
          } else {
            showToast.warning(`Player saved, but sign-in was not enabled: ${login.message || 'try again from their profile.'}`);
          }
        }
        reset();
        onSuccess();
        onClose();
      } else {
        setServerError('Failed to register player.');
      }
    } catch (err: any) {
      setServerError(err?.message || 'Network error while registering player.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Register New Player"
      footer={
        <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit(onSubmit)}
            loading={isSubmitting}
          >
            Save Player
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="form-stack">
        {serverError && (
          <Alert variant="danger" title="Registration Failed">
            {serverError}
          </Alert>
        )}

        <div className="form-grid-2">
          <Input
            label="Full Name *"
            placeholder="e.g. Jawad"
            {...register('name', { required: 'Player name is required' })}
            error={errors.name?.message}
          />
          <Input
            label={allowSignIn ? 'Phone / WhatsApp *' : 'Phone / WhatsApp'}
            placeholder="e.g. 0300-1234567"
            {...register('phone', {
              validate: (v, all) => !all.allowSignIn || !!v.trim() || 'Needed for sign-in: the player signs in with it.',
            })}
            error={errors.phone?.message}
          />
        </div>

        <div className="form-grid-2">
          <Select
            label="Player Role"
            options={PLAYER_ROLE_OPTIONS}
            {...register('role')}
            error={errors.role?.message}
          />
          <Input
            label="Jersey Number"
            type="number"
            placeholder="e.g. 20"
            {...register('jerseyNumber')}
            error={errors.jerseyNumber?.message}
          />
        </div>

        <Input
          label="Email Address"
          type="email"
          placeholder="player@example.com"
          {...register('email')}
          error={errors.email?.message}
        />

        <Input
          label="Kit Notes / Sizes"
          placeholder="e.g. Code: JS-20 | Shirt: XL | Trouser: XL"
          {...register('notes')}
          error={errors.notes?.message}
        />

        <div className="form-section-divider" />
        <Checkbox
          label="Let this player sign in"
          description="They sign in with their phone number and see only their own ledger."
          checked={allowSignIn}
          onChange={(e) => setValue('allowSignIn', e.target.checked, { shouldValidate: false })}
        />
        {allowSignIn && (
          <Input
            label="First password *"
            type="text"
            autoComplete="off"
            helperText="Share it with the player. They will be asked to choose their own after signing in."
            {...register('loginPassword', {
              validate: (v, all) =>
                !all.allowSignIn ||
                v.length >= PASSWORD_MIN_LENGTH ||
                `At least ${PASSWORD_MIN_LENGTH} characters.`,
            })}
            error={errors.loginPassword?.message}
          />
        )}
      </form>
    </Modal>
  );
};
