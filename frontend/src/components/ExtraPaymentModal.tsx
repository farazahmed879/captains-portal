'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Modal } from './Modal';
import { Input, DatePicker, Textarea, Button } from './ui';
import { fetchApi } from '../lib/api';
import { showToast } from '../lib/alerts';
import { ExpenseCategory } from '../constants';

interface ExtraPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tournament: { _id: string; name: string; teamId?: string | { _id: string } };
}

interface FormValues {
  title: string;
  amount: number | '';
  expenseDate: string;
  notes: string;
}

const today = () => new Date().toISOString().split('T')[0];
const emptyValues = (): FormValues => ({ title: '', amount: '', expenseDate: today(), notes: '' });

/**
 * Records an extra payment made for a tournament (organizer installment, knock-out fee…).
 * Saved as a tournament expense, so it counts towards the tournament's money out.
 */
export const ExtraPaymentModal: React.FC<ExtraPaymentModalProps> = ({ isOpen, onClose, onSuccess, tournament }) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ defaultValues: emptyValues() });

  useEffect(() => {
    if (isOpen) reset(emptyValues());
  }, [isOpen, reset]);

  const teamId = typeof tournament.teamId === 'string' ? tournament.teamId : tournament.teamId?._id;

  const onSubmit = async (values: FormValues) => {
    if (!teamId) {
      showToast.error('This tournament has no team, so the payment cannot be recorded.');
      return;
    }
    try {
      const res = await fetchApi<{ success: boolean; message?: string }>('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          teamId,
          tournamentId: tournament._id,
          category: ExpenseCategory.TOURNAMENT_ENTRY_FEE,
          title: values.title.trim(),
          amount: Number(values.amount),
          expenseDate: values.expenseDate || today(),
          description: values.notes.trim() || undefined,
        }),
      });
      if (res.success) {
        showToast.success('Extra tournament payment recorded.');
        onSuccess();
        onClose();
      } else {
        showToast.error(res.message || 'Could not record the payment.');
      }
    } catch (err: any) {
      showToast.error(err?.message || 'Could not record the payment.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add Extra Payment — ${tournament.name}`}
      subtitle="Record an additional tournament payment (organizer installment, ball/umpire fee, etc.)"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit(onSubmit)} loading={isSubmitting}>
            Save Extra Payment
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="form-stack">
        <Input
          label="Payment Title / Purpose"
          required
          placeholder="e.g. Organizer Extra Installment / Knock-out Fee"
          error={errors.title?.message}
          {...register('title', { validate: (v) => !!v.trim() || 'Enter what the payment was for.' })}
        />
        <div className="grid-2">
          <Input
            label="Amount (Rs.)"
            required
            type="number"
            placeholder="5000"
            onWheel={(e) => e.currentTarget.blur()}
            error={errors.amount?.message}
            {...register('amount', {
              required: 'Enter the amount.',
              min: { value: 1, message: 'Amount must be more than 0.' },
            })}
          />
          <DatePicker
            label="Payment Date"
            value={watch('expenseDate')}
            onChange={(e) => setValue('expenseDate', e.target.value)}
          />
        </div>
        <Textarea
          label="Notes / Reference"
          rows={2}
          placeholder="Optional payment note or receipt reference..."
          {...register('notes')}
        />
      </form>
    </Modal>
  );
};
