import React, { useState } from 'react';
import { X } from 'lucide-react';
import { sb } from '../lib/supabase';

interface Props {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const AuthModal: React.FC<Props> = ({ open, onClose, onToast }) => {
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleGoogle = async () => {
    setBusy(true);
    const timer = window.setTimeout(() => setBusy(false), 8000);
    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { data, error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) {
        window.clearTimeout(timer);
        setBusy(false);
        onToast(error.message || 'Sign-in failed');
        return;
      }
      if (data?.url) window.location.assign(data.url);
    } catch {
      window.clearTimeout(timer);
      setBusy(false);
      onToast('Google Sign-In failed. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="surface-card rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Sign in to Minds</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-xl surface-elevated">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Sign in with your Google account to create posts, get your own room automatically, and comment.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full h-11 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-sm shadow disabled:opacity-60"
        >
          {busy ? 'Opening Google...' : 'Continue with Google'}
        </button>
      </div>
    </div>
  );
};
