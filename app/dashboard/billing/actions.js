'use server';

import { createClient } from '@/lib/supabase/server';
import { buildPaymentUrl } from '@/lib/robokassa';

const PRO_PRICE = 590; // ₽/мес — поменяй под свою реальную цену

export async function createUpgradePayment() {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Не авторизован' };

  // Пока не заполнены реальные ключи RoboKassa (например, до оформления
  // самозанятости) — честно сообщаем об этом, а не создаём битую ссылку.
  if (!process.env.ROBOKASSA_MERCHANT_LOGIN || !process.env.ROBOKASSA_PASSWORD1) {
    return {
      success: false,
      error: 'Оплата пока не настроена. Загляните позже — мы работаем над этим.'
    };
  }

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .single();
  if (!workspace) return { success: false, error: 'Workspace не найден' };

  const { data: payment, error } = await supabase
    .from('payments')
    .insert({ workspace_id: workspace.id, amount: PRO_PRICE, status: 'pending' })
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  const url = buildPaymentUrl({
    outSum: PRO_PRICE,
    invId: payment.invoice_id,
    description: 'ExpiryGuard Pro — 1 месяц',
    shpParams: { workspace: workspace.id }
  });

  return { success: true, url };
}
