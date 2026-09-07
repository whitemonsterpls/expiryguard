import { createClient } from '@supabase/supabase-js';
import { dispatchAlert } from '@/lib/notifications/dispatch';

// Явно запрещаем Next.js пытаться статически отрендерить/выполнить
// этот роут во время сборки — он должен работать только по реальному
// запросу, когда все переменные окружения точно доступны.
export const dynamic = 'force-dynamic';

// Используем service_role ключ напрямую — эта задача выполняется на сервере
// по расписанию, без сессии конкретного пользователя, и должна видеть данные
// всех workspace. service_role обходит Row Level Security, поэтому ключ
// нигде не должен попадать в код, доступный браузеру.
// Клиент создаём внутри функции, а не при загрузке модуля — иначе
// сборка на Vercel падает, если переменные окружения ещё не добавлены
// в момент самого первого деплоя.
function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );
}

const THRESHOLDS = [30, 14, 7, 1];

const TYPE_LABELS = {
  domain: 'Домен',
  ssl: 'SSL-сертификат',
  subscription: 'Подписка',
  contract: 'Контракт',
  license: 'Лицензия'
};

export async function GET(request) {
  const supabase = getSupabaseClient();
  // Защита эндпоинта: секрет можно передать заголовком (так это делает
  // Vercel Cron в проде) или query-параметром (удобно для ручной проверки
  // из браузера при локальной разработке).
  const { searchParams } = new URL(request.url);
  const headerSecret = request.headers.get('authorization')?.replace('Bearer ', '');
  const querySecret = searchParams.get('secret');
  const providedSecret = headerSecret || querySecret;

  if (providedSecret !== process.env.CRON_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: items, error: itemsError } = await supabase
    .from('tracked_items')
    .select('*, workspaces(id, notification_channels(*))');

  if (itemsError) {
    return Response.json({ error: itemsError.message }, { status: 500 });
  }

  let checked = 0;
  let sent = 0;
  const errors = [];

  for (const item of items) {
    checked++;

    const expiresAt = new Date(item.expires_at);
    expiresAt.setHours(0, 0, 0, 0);
    const daysLeft = Math.round((expiresAt - today) / (1000 * 60 * 60 * 24));

    if (!THRESHOLDS.includes(daysLeft)) continue;

    // Защита от повторной отправки — если для этого объекта и этого порога
    // уведомление уже отправлялось, пропускаем.
    const { data: alreadySent } = await supabase
      .from('notification_log')
      .select('id')
      .eq('tracked_item_id', item.id)
      .eq('days_before', daysLeft)
      .maybeSingle();

    if (alreadySent) continue;

    const channels = (item.workspaces?.notification_channels || []).filter(
      (c) => c.is_active
    );

    if (channels.length === 0) continue;

    const payload = {
      itemName: item.name,
      itemType: TYPE_LABELS[item.type] || item.type,
      expiresAt: item.expires_at,
      daysLeft
    };

    let anySucceeded = false;

    for (const channel of channels) {
      try {
        await dispatchAlert(channel, payload);
        anySucceeded = true;
        sent++;
      } catch (err) {
        errors.push(`${item.name} → ${channel.type}: ${err.message}`);
      }
    }

    // Отмечаем как отправленное, если хотя бы один канал сработал —
    // иначе при следующем запуске крона попробуем ещё раз для всех каналов.
    if (anySucceeded) {
      await supabase
        .from('notification_log')
        .insert({ tracked_item_id: item.id, days_before: daysLeft });
    }
  }

  return Response.json({ checked, sent, errors });
}
