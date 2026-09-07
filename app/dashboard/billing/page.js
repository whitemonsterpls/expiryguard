import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import UpgradeButton from './UpgradeButton';

export default async function BillingPage() {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .single();

  const isPro = workspace.plan === 'pro';

  return (
    <main className="min-h-screen px-6 py-10 max-w-3xl mx-auto text-ink">
      <div className="mb-8 flex items-start justify-between">
        <div>
        <Link href="/dashboard" className="text-sm text-muted hover:text-ink">
          ← Назад к дашборду
        </Link>
        <h1 className="font-display text-2xl mt-3">Тариф</h1>
        </div>
        <ThemeToggle />
      </div>

      <div className="border border-line rounded-md p-5 bg-surface">
        <p className="text-sm text-muted mb-1">Текущий план</p>
        <p className="font-display text-xl mb-4">
          {isPro ? 'Pro' : 'Free'}
          {isPro && workspace.pro_expires_at && (
            <span className="text-sm text-muted font-normal font-mono">
              {' '}
              · активен до {workspace.pro_expires_at}
            </span>
          )}
        </p>

        {!isPro ? (
          <>
            <p className="text-sm text-muted mb-4">
              Pro снимает лимит в 3 объекта и открывает безлимитное отслеживание.
            </p>
            <UpgradeButton />
          </>
        ) : (
          <>
            <p className="text-sm text-muted mb-4">
              Продление ручное — примерно за 3 дня до окончания срока мы пришлём письмо
              со ссылкой на оплату. Можно продлить и заранее прямо сейчас — новый период
              добавится к текущему, а не начнётся с нуля.
            </p>
            <UpgradeButton label="Продлить ещё на месяц — 590 ₽" />
          </>
        )}
      </div>
    </main>
  );
}
