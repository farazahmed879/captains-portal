import { redirect } from 'next/navigation';

/** The profile now lives under Settings; keep old links working. */
export default function ProfileRedirect() {
  redirect('/settings#profile');
}
