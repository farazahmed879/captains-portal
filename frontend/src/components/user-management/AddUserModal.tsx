import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Check } from 'lucide-react';
import { Modal, Input, Button } from '../ui';
import { ROLE_LIST, UserRoleType } from '../RoleSelectDropdown';
import { PASSWORD_MIN_LENGTH } from '../../constants';

export interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPending: boolean;
  onSubmit: (userData: {
    name: string;
    phone?: string;
    email?: string;
    password: string;
    role: UserRoleType;
  }) => void;
}

interface FormValues {
  name: string;
  phone: string;
  email: string;
  password: string;
  role: UserRoleType;
}

/** No default password: the admin chooses one and passes it on to the new user. */
const EMPTY: FormValues = { name: '', phone: '', email: '', password: '', role: 'captain' };

export const AddUserModal: React.FC<AddUserModalProps> = ({ isOpen, onClose, isPending, onSubmit }) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: EMPTY });

  useEffect(() => {
    if (isOpen) reset(EMPTY);
  }, [isOpen, reset]);

  const role = watch('role');

  const submit = (values: FormValues) =>
    onSubmit({
      name: values.name.trim(),
      phone: values.phone.trim() || undefined,
      email: values.email.trim() || undefined,
      password: values.password,
      role: values.role,
    });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New User Account"
      subtitle="Add a captain, treasurer, viewer or admin. Players get sign-in from their own profile."
      maxWidth="500px"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit(submit)} loading={isPending}>
            {isPending ? 'Creating User...' : 'Create Account'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="admin-add-user-form form-stack">
        <Input
          label="Full Name *"
          placeholder="e.g. Babar Azam"
          autoFocus
          error={errors.name?.message}
          {...register('name', { validate: (v) => !!v.trim() || 'Please enter the user’s name.' })}
        />

        <div className="form-grid-2">
          <Input
            label="Phone Number"
            placeholder="0300-1234567"
            error={errors.phone?.message}
            {...register('phone', {
              validate: (v, all) => !!v.trim() || !!all.email.trim() || 'Give a phone number or an email.',
            })}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="captain@club.com"
            error={errors.email?.message}
            {...register('email', {
              pattern: { value: /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email.' },
            })}
          />
        </div>

        {/* Role: selectable cards */}
        <div className="form-group">
          <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>
            Assign Role Permission *
          </label>
          <div className="modal-role-picker-grid">
            {ROLE_LIST.filter((r) => r.value !== 'super_admin').map((r) => {
              const isSelected = role === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  className={`modal-role-card ${isSelected ? 'selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setValue('role', r.value)}
                >
                  <div className="modal-role-card-header">
                    <div className="modal-role-card-check-pill">{isSelected && <Check size={11} strokeWidth={3} />}</div>
                  </div>
                  <div className="modal-role-card-title">{r.label}</div>
                  <div className="modal-role-card-desc">{r.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label="Initial Password *"
          type="text"
          autoComplete="off"
          helperText="Choose one and share it with the user."
          error={errors.password?.message}
          {...register('password', {
            required: 'Choose a password.',
            minLength: { value: PASSWORD_MIN_LENGTH, message: `At least ${PASSWORD_MIN_LENGTH} characters.` },
          })}
        />
      </form>
    </Modal>
  );
};
