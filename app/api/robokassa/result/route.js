import { createClient } from '@supabase/supabase-js';
import { verifyResultSignature } from '@/lib/robokassa';

// Явно запрещаем Next.js пытаться статически отрендерить/выполнить
// этот роут во время сборки — он должен работать только по реальному
// запросу, когда все переменные окружения точно доступны.
export const dynamic = 'force-dynamic';

// service_role ключ нужен здесь по той же причине, что и в cron-задачах —
// это серверный вебхук без пользовательской сессии, ему нужен полный доступ.
// Клиент создаём внутри функции, а не при загрузке модуля — иначе
// сборка на Vercel падает, если переменные окружения ещё не добавлены
// в момент самого первого деплоя.
function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );
}

export async function POST(request) {
  const supabase = getSupabaseClient();
  const formData = await request.formData();
  const outSum = formData.get('OutSum');
  const invId = formData.get('InvId');
  const signature = formData.get('SignatureValue');
  const workspaceId = formData.get('Shp_workspace');

  if (!outSum || !invId || !signature || !workspaceId) {
    console.error('[robokassa] missing params in webhook', {
      outSum,
      invId,
      hasSignature: !!signature,
      workspaceId
    });
    return new Response('Missing params', { status: 400 });
  }

  const isValid = verifyResultSignature({
    outSum,
    invId,
    signature,
    shpParams: { workspace: workspaceId }
  });

  if (!isValid) {
    console.error('[robokassa] invalid signature for InvId', invId);
    return new Response('bad sign', { status: 400 });
  }

  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('invoice_id', invId)
    .maybeSingle();

  if (!payment) {
    console.error('[robokassa] payment not found for InvId', invId);
    return new Response('Invoice not found', { status: 400 });
  }

  // Защита от повторной обработки одного и того же вебхука
  // (RoboKassa иногда шлёт уведомление дважды).
  if (payment.status !== 'paid') {
    await supabase
      .from('payments')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', payment.id);

    const { data: workspace } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .single();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Если подписка ещё активна — продлеваем от даты её окончания,
    // а не от сегодня, чтобы досрочная оплата не "сжигала" оставшиеся дни.
    const currentExpiry = workspace?.pro_expires_at
      ? new Date(workspace.pro_expires_at)
      : today;
    const base = currentExpiry > today ? currentExpiry : today;

    const newExpiry = new Date(base);
    newExpiry.setDate(newExpiry.getDate() + 30);

    await supabase
      .from('workspaces')
      .update({
        plan: 'pro',
        pro_expires_at: newExpiry.toISOString().split('T')[0]
      })
      .eq('id', workspaceId);
  }

  // RoboKassa требует именно такой формат ответа — иначе будет считать,
  // что мы не подтвердили получение, и продолжит слать повторные уведомления.
  return new Response(`OK${invId}`);
}
