import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import DashboardClient from './DashboardClient';

export default async function DashboardPage() {
  const supabase = createClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  let { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (!workspace) {
    const { data: created } = await supabase
      .from('workspaces')
      .insert({ owner_id: user.id, name: 'Моё пространство', plan: 'free' })
      .select()
      .single();
    workspace = created;
  }

  const { data: items } = await supabase
    .from('tracked_items')
    .select('*')
    .eq('workspace_id', workspace.id)
    .order('expires_at', { ascending: true });

  const canAddMore = workspace.plan !== 'free' || (items?.length ?? 0) < 3;

  return (
    <main className="min-h-screen px-6 py-10 max-w-3xl mx-auto text-ink">
      <div className="flex items-center justify-between mb-10 pb-6 border-b border-line">
        <div>
          <Link href="/dashboard" className="font-display text-lg">ExpiryGuard</Link>
          <p className="text-sm text-muted mt-1 font-mono">
            {user.email} · план {workspace.plan}
          </p>
        </div>
        <div className="flex items-center gap-5">
          <ThemeToggle />
          <Link href="/dashboard/settings" className="text-sm text-muted hover:text-ink">
            Уведомления
          </Link>
          <Link href="/dashboard/billing" className="text-sm text-muted hover:text-ink">
            Тариф
          </Link>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-muted hover:text-ink">Выйти</button>
          </form>
        </div>
      </div>

      <DashboardClient items={items || []} canAddMore={canAddMore} />
    </main>
  );
}
