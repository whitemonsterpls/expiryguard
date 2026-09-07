import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import ChannelsClient from './ChannelsClient';

export default async function SettingsPage() {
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

  const { data: channels } = await supabase
    .from('notification_channels')
    .select('*')
    .eq('workspace_id', workspace.id)
    .order('id', { ascending: true });

  return (
    <main className="min-h-screen px-6 py-10 max-w-3xl mx-auto text-ink">
      <div className="mb-8 flex items-start justify-between">
        <div>
        <Link href="/dashboard" className="text-sm text-muted hover:text-ink">
          ← Назад к дашборду
        </Link>
        <h1 className="font-display text-2xl mt-3">Настройки уведомлений</h1>
        <p className="text-sm text-muted mt-1">
          Куда слать напоминания за 30, 14, 7 и 1 день до истечения срока.
        </p>
        </div>
        <ThemeToggle />
      </div>

      <ChannelsClient channels={channels || []} userEmail={user.email} />

      <div className="mt-10 border-t border-line pt-8">
        <h3 className="text-sm font-medium mb-3">Как подключить Telegram</h3>
        <ol className="text-sm text-muted space-y-2 list-decimal list-inside">
          <li>Откройте Telegram, найдите бота <b className="text-ink">@userinfobot</b> и отправьте ему любое сообщение — он пришлёт в ответ ваш личный Chat ID (набор цифр).</li>
          <li>Найдите в Telegram бота проекта (его имя вам нужно узнать у администратора — если это ваш собственный бот, см. README для Дня 3) и нажмите "Start".</li>
          <li>Скопируйте Chat ID из ответа @userinfobot и вставьте его в поле выше, выбрав тип канала "Telegram".</li>
          <li>Нажмите "Тест" рядом с добавленным каналом — если всё настроено верно, придёт тестовое сообщение.</li>
        </ol>
      </div>
    </main>
  );
}
