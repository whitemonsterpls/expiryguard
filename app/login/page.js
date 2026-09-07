'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [checkingSession, setCheckingSession] = useState(true);
  const supabase = createClient();

  // Если сессия уже есть (человек и так вошёл) — незачем заставлять его
  // логиниться заново, сразу отправляем в дашборд.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace('/dashboard');
      } else {
        setCheckingSession(false);
      }
    });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('sending');

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`
      }
    });

    setStatus(error ? 'error' : 'sent');
  }

  if (checkingSession) {
    return <main className="min-h-screen" />;
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 text-ink relative">
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-lg">ExpiryGuard</Link>
        <p className="text-sm text-muted mt-3 mb-6">
          Введите email — пришлём ссылку для входа, без пароля.
        </p>

        {status === 'sent' ? (
          <div className="border-l-2 border-brand pl-4 py-1 text-sm text-ink/80">
            Проверьте почту — мы отправили ссылку на {email}.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full rounded-md bg-brand text-white font-medium py-2.5 text-sm hover:bg-brandHover transition-colors disabled:opacity-50"
            >
              {status === 'sending' ? 'Отправляем…' : 'Получить ссылку для входа'}
            </button>
            {status === 'error' && (
              <p className="text-sm text-danger">
                Не получилось отправить письмо. Попробуйте ещё раз.
              </p>
            )}
          </form>
        )}
      </div>
    </main>
  );
}
