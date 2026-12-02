'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Header } from '../../components/Header';
import { Avatar, Badge, Button, Input } from '../../components/ui';
import { PlayerCharts } from '../../components/detail-charts';
import { useAuth } from '../../lib/auth';
import { fetchApi } from '../../lib/api';
import { showToast } from '../../lib/alerts';
import { formatCurrency } from '../../lib/format';
import { useDockPrefs, type DockPosition } from '../../lib/dockPrefs';
import { useInstallPrompt } from '../../lib/pwa';
import { usePushNotifications } from '../../lib/notifications';
import { useIsMobile } from '../../lib/useMediaQuery';
import { UserRole, APP_INFO, PASSWORD_MIN_LENGTH, getUserRoleLabel, isPlaceholderEmail, isPlayerRole } from '../../constants';
import styles from './settings.module.css';
import { BackupsSection } from './BackupsSection';
import { LoginScreenSection } from './LoginScreenSection';

const SECTIONS = [
  { id: 'profile', label: 'Profile', hint: 'Your details and cricket record' },
  { id: 'security', label: 'Security', hint: 'Password and sign out' },
  { id: 'preferences', label: 'Preferences', hint: 'Notifications, dock, app install' },
  { id: 'account', label: 'Account', hint: 'Role and linked player' },
  // Changes the sign-in page for everyone: admins and the super admin (the API agrees).
  { id: 'login-screen', label: 'Login screen', hint: 'Photo on the sign-in page', access: 'admin' },
  // Admins can back up and see the history; only the super admin can download a file (the API agrees).
  { id: 'backups', label: 'Backups', hint: 'Back up now, history, email & Drive', access: 'admin' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];
const ADMIN_ROLES: string[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN];
const canSee = (s: (typeof SECTIONS)[number], role?: string) =>
  !('access' in s) || ADMIN_ROLES.includes(role || '');

/** What the phone-notification switch says for each state of this device. */
const PUSH_STATE_TEXT: Record<string, string> = {
  on: 'On for this device: squad call-ups and fee reminders arrive even when the app is closed.',
  off: 'Get squad call-ups and fee reminders on this device, even when the app is closed.',
  denied: 'Blocked for this site. Allow notifications in your browser settings, then come back.',
  unsupported: 'This browser can’t show notifications. On iPhone, install the app to the Home Screen first.',
  unavailable: 'Not set up on the server yet.',
};

const DOCK_POSITIONS: { value: DockPosition; label: string }[] = [
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

/** Settings: profile (editable), security, preferences and account, one section at a time. */
export default function SettingsPage() {
  const { user, isLoading, refreshUser, logout } = useAuth();
  const [section, setSection] = useState<SectionId>('profile');
  const linked = useLinkedPlayer(user?.playerId);

  // Deep links: /settings#security opens that section; switching sections updates the hash.
  useEffect(() => {
    const fromHash = window.location.hash.replace('#', '') as SectionId;
    if (SECTIONS.some((s) => s.id === fromHash)) setSection(fromHash);
  }, []);
  const openSection = (id: SectionId) => {
    setSection(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  if (isLoading || !user) {
    return (
      <>
        <Header title="Settings" />
        <div className="content-body" style={{ color: 'var(--text-muted)' }}>
          Loading…
        </div>
      </>
    );
  }

  const sections = SECTIONS.filter((s) => canSee(s, user.role));
  const current = sections.find((s) => s.id === section) || sections[0];

  return (
    <>
      <Header title="Settings" />
      <div className="content-body">
        <div className={styles.layout}>
          <nav className={styles.nav} aria-label="Settings sections">
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`${styles.navItem} ${s.id === current.id ? styles.navItemActive : ''}`}
                aria-current={s.id === current.id ? 'page' : undefined}
                onClick={() => openSection(s.id)}
              >
                <span className={styles.navLabel}>{s.label}</span>
                <span className={styles.navHint}>{s.hint}</span>
              </button>
            ))}
          </nav>

          <div className={styles.content}>
            <header className={styles.sectionHead}>
              <h1 className={styles.sectionTitle}>{current.label}</h1>
              <p className={styles.sectionHint}>{current.hint}</p>
            </header>

            {current.id === 'profile' && <ProfileSection user={user} refreshUser={refreshUser} linked={linked} />}
            {current.id === 'security' && <SecuritySection onLogout={logout} refreshUser={refreshUser} />}
            {current.id === 'preferences' && <PreferencesSection />}
            {current.id === 'account' && <AccountSection user={user} linked={linked} />}
            {current.id === 'login-screen' && <LoginScreenSection />}
            {current.id === 'backups' && <BackupsSection canDownload={user.role === UserRole.SUPER_ADMIN} />}
          </div>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ Linked player */

interface LinkedPlayer {
  /** The account points at a player record. */
  hasLink: boolean;
  /** That record no longer exists (deleted); the link must be fixed by an admin. */
  missing: boolean;
  player: any | null;
  ledger: any | null;
}

/** The player record linked to this account (if any): career figures and fee history. */
function useLinkedPlayer(playerId?: string | null): LinkedPlayer {
  const query = useQuery({
    queryKey: ['players', playerId],
    queryFn: () => fetchApi<{ success: boolean; player: any; ledger: any }>(`/players/${playerId}`),
    enabled: !!playerId,
    retry: false,
  });
  return {
    hasLink: !!playerId,
    // fetchApi returns { success: false } for a 404 rather than throwing
    missing: !!playerId && (query.isError || query.data?.success === false),
    player: query.data?.player || null,
    ledger: query.data?.ledger || null,
  };
}

/* ------------------------------------------------------------------ Profile */

function ProfileSection({
  user,
  refreshUser,
  linked,
}: {
  user: any;
  refreshUser: () => Promise<void>;
  linked: LinkedPlayer;
}) {
  const isPlayer = isPlayerRole(user.role);
  const shownEmail = isPlaceholderEmail(user.email) ? '' : user.email || '';
  const saved = { name: user.name || '', email: shownEmail, phone: user.phone || '' };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<{ name: string; email: string; phone: string }>({ defaultValues: saved });

  // Re-sync the form when the account changes (e.g. after saving).
  useEffect(() => {
    reset(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.name, user.email, user.phone, reset]);

  const save = async (values: { name: string; email: string; phone: string }) => {
    try {
      const res = await fetchApi<{ success: boolean; message?: string }>('/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          // A player's sign-in phone is managed by their captain, so it is never sent from here.
          ...(isPlayer ? {} : { phone: values.phone.trim() }),
        }),
      });
      if (res.success) {
        await refreshUser();
        showToast.success('Your profile has been updated.');
      } else {
        showToast.error(res.message || 'Could not update your profile.');
      }
    } catch {
      showToast.error('Could not update your profile.');
    }
  };

  const { ledger, player } = linked;

  return (
    <>
      <section className={`${styles.card} ${styles.hero}`}>
        <Avatar name={user.name || '?'} size="lg" className={styles.heroAvatar} />
        <div className={styles.heroText}>
          <div className={styles.heroName}>{user.name}</div>
          <div className={styles.heroMeta}>
            <Badge variant="secondary">{getUserRoleLabel(user.role)}</Badge>
            {player?.jerseyNumber ? <span>#{player.jerseyNumber}</span> : null}
            {shownEmail && <span>{shownEmail}</span>}
            {user.phone && <span>{user.phone}</span>}
          </div>
        </div>
      </section>

      <form className={styles.card} onSubmit={handleSubmit(save)}>
        <h2 className={styles.cardTitle}>Your details</h2>
        <p className={styles.cardHint}>
          {isPlayer
            ? 'Your name and email. You sign in with your phone number.'
            : 'Your name, and the email or phone you sign in with.'}
        </p>
        <div className={styles.formGrid}>
          <Input
            label="Full name"
            required
            error={errors.name?.message}
            {...register('name', { validate: (v) => !!v.trim() || 'Enter your name.' })}
          />
          <Input
            label="Email"
            type="email"
            required={!isPlayer}
            placeholder={isPlayer ? 'Optional' : undefined}
            error={errors.email?.message}
            {...register('email', {
              validate: (v) => {
                if (!v.trim()) return isPlayer || 'Enter your email.';
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Enter a valid email.';
              },
            })}
          />
          <Input
            label="Phone"
            placeholder="e.g. 0300-1234567"
            readOnly={isPlayer}
            helperText={isPlayer ? 'Your sign-in phone. Ask your captain to change it.' : undefined}
            {...register('phone')}
          />
        </div>
        <div className={styles.actions}>
          {isDirty && (
            <Button type="button" variant="secondary" onClick={() => reset(saved)}>
              Discard
            </Button>
          )}
          <Button type="submit" variant="primary" loading={isSubmitting} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>

      {linked.missing && (
        <section className={`${styles.card} ${styles.notice}`}>
          <h2 className={styles.cardTitle}>Player record not found</h2>
          <p className={styles.cardHint}>
            Your account is linked to a player record that no longer exists, so your matches and fees can’t be shown
            here. Ask an admin to link your account to your current player record.
          </p>
        </section>
      )}

      {ledger && player && (
        <>
          <section className={styles.card}>
            <div className={styles.cardHeadRow}>
              <div>
                <h2 className={styles.cardTitle}>Your cricket</h2>
                <p className={styles.cardHint}>From your player record.</p>
              </div>
              <Link href={`/players/${user.playerId}`} className={styles.textLink}>
                Full player profile →
              </Link>
            </div>
            <div className={styles.statStrip}>
              <Stat label="Matches" value={String(ledger.matchesPlayed || 0)} />
              <Stat label="Tournaments" value={String(ledger.tournamentsCount || 0)} />
              <Stat label="Fees paid" value={formatCurrency(ledger.totalFeePaid)} />
              <Stat
                label="Still due"
                value={formatCurrency(ledger.pendingDue)}
                tone={(ledger.pendingDue || 0) > 0 ? 'due' : undefined}
              />
            </div>
          </section>
          <PlayerCharts matchHistory={ledger.matchHistory || []} />
        </>
      )}
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'due' }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span className={`${styles.statValue} ${tone === 'due' ? styles.statDue : ''}`}>{value}</span>
    </div>
  );
}

/* ----------------------------------------------------------------- Security */

function SecuritySection({ onLogout, refreshUser }: { onLogout: () => void; refreshUser: () => Promise<void> }) {
  type PasswordValues = { current: string; next: string; confirm: string };
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ defaultValues: { current: '', next: '', confirm: '' } });

  const save = async (values: PasswordValues) => {
    try {
      const res = await fetchApi<{ success: boolean; message?: string }>('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: values.current, newPassword: values.next }),
      });
      if (res.success) {
        reset();
        await refreshUser(); // clears the "choose your own password" notice
        showToast.success('Your password has been changed.');
      } else {
        showToast.error(res.message || 'Could not change your password.');
      }
    } catch {
      showToast.error('Could not change your password.');
    }
  };

  return (
    <>
      <form className={styles.card} onSubmit={handleSubmit(save)}>
        <h2 className={styles.cardTitle}>Change password</h2>
        <p className={styles.cardHint}>Enter your current password, then the new one twice.</p>
        <div className={styles.formGrid}>
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={errors.current?.message}
            {...register('current', { required: 'Enter your current password.' })}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            error={errors.next?.message}
            {...register('next', {
              required: 'Enter a new password.',
              minLength: { value: PASSWORD_MIN_LENGTH, message: `At least ${PASSWORD_MIN_LENGTH} characters.` },
            })}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={errors.confirm?.message}
            {...register('confirm', {
              validate: (v) => v === getValues('next') || 'Passwords do not match.',
            })}
          />
        </div>
        <div className={styles.actions}>
          <Button type="submit" variant="primary" loading={isSubmitting}>
            Update password
          </Button>
        </div>
      </form>

      <section className={`${styles.card} ${styles.rowCard}`}>
        <div>
          <h2 className={styles.cardTitle}>Sign out</h2>
          <p className={styles.cardHint}>Sign out of {APP_INFO.name} on this device.</p>
        </div>
        <Button variant="secondary" onClick={onLogout}>
          Sign out
        </Button>
      </section>
    </>
  );
}

/* -------------------------------------------------------------- Preferences */

function PreferencesSection() {
  const { position, autoHide, update } = useDockPrefs();
  const { canInstall, needsIosSteps, promptInstall } = useInstallPrompt();
  const push = usePushNotifications();
  const isMobile = useIsMobile();
  const { user } = useAuth();
  // Player accounts have no dock (only their own ledger), so there is nothing to set.
  const showDock = !isPlayerRole(user?.role);

  return (
    <>
      {showDock && (
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Navigation dock</h2>
          <p className={styles.cardHint}>
            {isMobile
              ? 'On phones the tab bar is always at the bottom; these apply on larger screens.'
              : 'Where the app dock sits on larger screens.'}
          </p>

          <div className={styles.prefRow}>
            <div>
              <div className={styles.prefLabel}>Position</div>
              <div className={styles.prefHint}>Bottom, left or right edge of the screen.</div>
            </div>
            <div className={styles.segment} role="radiogroup" aria-label="Dock position">
              {DOCK_POSITIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  aria-checked={position === p.value}
                  className={`${styles.segmentBtn} ${position === p.value ? styles.segmentBtnActive : ''}`}
                  onClick={() => update({ position: p.value })}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <label className={styles.prefRow}>
            <div>
              <div className={styles.prefLabel}>Auto-hide</div>
              <div className={styles.prefHint}>Hide the dock until the pointer reaches the screen edge.</div>
            </div>
            <input
              type="checkbox"
              className="dock-switch"
              checked={autoHide}
              onChange={(e) => update({ autoHide: e.target.checked })}
            />
          </label>
        </section>
      )}

      <section className={`${styles.card} ${styles.rowCard}`}>
        <div>
          <h2 className={styles.cardTitle}>Phone notifications</h2>
          <p className={styles.cardHint}>{PUSH_STATE_TEXT[push.state]}</p>
        </div>
        {push.state === 'on' ? (
          <Button variant="secondary" loading={push.busy} onClick={() => push.disable()}>
            Turn off
          </Button>
        ) : push.state === 'off' ? (
          <Button
            variant="primary"
            loading={push.busy}
            onClick={async () => {
              const error = await push.enable();
              if (error) showToast.error(error);
              else showToast.success('Notifications are on for this device.');
            }}
          >
            Turn on
          </Button>
        ) : null}
      </section>

      <section className={`${styles.card} ${styles.rowCard}`}>
        <div>
          <h2 className={styles.cardTitle}>Install the app</h2>
          <p className={styles.cardHint}>
            {canInstall
              ? needsIosSteps
                ? 'In Safari tap Share, then “Add to Home Screen”.'
                : `Add ${APP_INFO.name} to this device as an app.`
              : 'Already installed, or this browser can’t install apps.'}
          </p>
        </div>
        {canInstall && !needsIosSteps && (
          <Button variant="secondary" onClick={() => promptInstall()}>
            Install
          </Button>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ Account */

function AccountSection({ user, linked }: { user: any; linked: LinkedPlayer }) {
  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Account</h2>
      <p className={styles.cardHint}>Your role is set by an admin.</p>
      <dl className={styles.facts}>
        <div>
          <dt>Role</dt>
          <dd>{getUserRoleLabel(user.role)}</dd>
        </div>
        <div>
          <dt>Linked player</dt>
          <dd>
            {linked.player ? (
              <Link href={`/players/${linked.player._id || user.playerId}`} className={styles.textLink}>
                {linked.player.name}
              </Link>
            ) : linked.missing ? (
              <span className={styles.warnText}>Linked record not found</span>
            ) : (
              <span className={styles.muted}>{linked.hasLink ? 'Loading…' : 'Not linked'}</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Sign-in email</dt>
          <dd>{user.email || <span className={styles.muted}>Not set</span>}</dd>
        </div>
        <div>
          <dt>Sign-in phone</dt>
          <dd>{user.phone || <span className={styles.muted}>Not set</span>}</dd>
        </div>
      </dl>
    </section>
  );
}
