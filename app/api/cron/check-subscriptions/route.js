import { createClient } from '@supabase/supabase-js';
import { sendRenewalReminderEmail } from '@/lib/notifications/email';

// Явно запрещаем Next.js пытаться статически отрендерить/выполнить
// этот роут во время сборки — он должен работать только по реальному
// запросу, когда все переменные окружения точно доступны.
export const dynamic = 'force-dynamic';

// Клиент создаём внутри функции, а не при загрузке модуля — иначе
// сборка на Vercel падает, если переменные окружения ещё не добавлены
// в момент самого первого деплоя.
function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );
}

const REMINDER_THRESHOLDS = [3, 1];

export async function GET(request) {
  const supabase = getSupabaseClient();
  const { searchParams } = new URL(request.url);
  const headerSecret = request.headers.get('authorization')?.replace('Bearer ', '');
  const querySecret = searchParams.get('secret');

  if ((headerSecret || querySecret) !== process.env.CRON_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: proWorkspaces, error } = await supabase
    .from('workspaces')
    .select('*')
    .eq('plan', 'pro');

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  let remindersSent = 0;
  let downgraded = 0;
  const errors = [];

  for (const workspace of proWorkspaces || []) {
    if (!workspace.pro_expires_at) continue;

    const expiresAt = new Date(workspace.pro_expires_at);
    expiresAt.setHours(0, 0, 0, 0);
    const daysLeft = Math.round((expiresAt - today) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) {
      await supabase.from('workspaces').update({ plan: 'free' }).eq('id', workspace.id);
      downgraded++;
      continue;
    }

    if (REMINDER_THRESHOLDS.includes(daysLeft)) {
      // Email пользователя хранится не в workspaces, а в auth.users —
      // достаём его через admin API сервисным ключом.
      const { data: userData, error: userError } = await supabase.auth.admin.getUserById(
        workspace.owner_id
      );

      if (userError || !userData?.user?.email) {
        errors.push(`workspace ${workspace.id}: не удалось найти email владельца`);
        continue;
      }

      try {
        await sendRenewalReminderEmail({ to: userData.user.email, daysLeft });
        remindersSent++;
      } catch (err) {
        errors.push(`workspace ${workspace.id}: ${err.message}`);
      }
    }
  }

  return Response.json({
    checked: (proWorkspaces || []).length,
    remindersSent,
    downgraded,
    errors
  });
}
