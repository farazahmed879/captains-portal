'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useAuth, DASHBOARD_PATH } from '../../lib/auth';
import {
  Phone, Lock, Eye, EyeOff, ArrowRight, Trophy, Users, Wallet
} from 'lucide-react';
import { AuthLayout, AuthCard, AuthInput, AuthButton } from '../../components/auth';

interface LoginFormValues {
  phone: string;
  password?: string;
}

/** Demo shortcut: only in local development, never on the live site (the demo account sees real club data). */
const SHOW_DEMO = process.env.NODE_ENV !== 'production';
const DEMO = { phone: '0300-9999999', password: 'password123' };

export default function LoginPage() {
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      phone: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setNotice(null);

    const result = await login(values.phone.trim(), values.password || '');

    if (result.success) {
      window.location.href = result.home || DASHBOARD_PATH;
    } else {
      setServerError(result.message || 'Invalid credentials. Please verify your phone number.');
    }
  };

  const handleQuickLogin = async (demoPhone: string, demoPass: string) => {
    setValue('phone', demoPhone);
    setValue('password', demoPass);
    setServerError(null);
    setNotice(null);

    const result = await login(demoPhone, demoPass);
    if (result.success) {
      window.location.href = result.home || DASHBOARD_PATH;
    } else {
      setServerError(result.message || 'Quick login failed');
    }
  };

  return (
    <AuthLayout
      topbar={{ actionText: 'New captain?', actionLinkText: 'Create account', actionHref: '/register' }}
      hero={{
        eyebrow: 'For cricket captains & treasurers',
        title: 'Every rupee of your squad, accounted for.',
        description:
          'Match fees, tournament entries, sponsors and player dues in one ledger your whole team can trust.',
        badges: [
          { icon: <Wallet size={13} />, text: 'Match fees' },
          { icon: <Users size={13} />, text: 'Player ledgers' },
          { icon: <Trophy size={13} />, text: 'Tournaments' },
        ],
      }}
    >
        {/* Right Form Card */}
        <AuthCard
          title="Welcome back."
          subtitle="Sign in to your Captains Portal workspace."
          error={serverError}
          notice={notice}
          footerPrompt={
            <>
              <div className="auth-switch-prompt">
                <span>New to Captains Portal?</span>
                <Link href="/register" className="auth-switch-link">
                  Create an account
                </Link>
              </div>

              {SHOW_DEMO && (
                <button
                  type="button"
                  className="auth-demo-link"
                  onClick={() => handleQuickLogin(DEMO.phone, DEMO.password)}
                >
                  Use demo account <span>(development only)</span>
                </button>
              )}
            </>
          }
        >
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <AuthInput
              label="Phone number or email"
              placeholder="0300-1234567"
              autoComplete="username"
              autoFocus
              icon={<Phone size={16} />}
              hint="Players: use the phone number your captain registered."
              error={errors.phone?.message}
              {...register('phone', {
                required: 'Enter your phone number or email.',
                minLength: { value: 5, message: 'That looks too short.' },
              })}
            />

            <AuthInput
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Your password"
              autoComplete="current-password"
              icon={<Lock size={16} />}
              rightElement={
                <button
                  type="button"
                  className="auth-toggle-password"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
              error={errors.password?.message}
              {...register('password', { required: 'Enter your password.' })}
            />

            <div className="auth-remember-row">
              <button
                type="button"
                onClick={() => {
                  setServerError(null);
                  setNotice('Ask your captain or club admin to set a new password for you.');
                }}
                className="auth-forgot-link"
              >
                Forgot password?
              </button>
            </div>

            <AuthButton
              type="submit"
              id="login-submit-btn"
              isLoading={isSubmitting}
              loadingText="Signing in…"
              iconRight={<ArrowRight size={16} />}
            >
              Sign in
            </AuthButton>
          </form>
        </AuthCard>
    </AuthLayout>
  );
}
