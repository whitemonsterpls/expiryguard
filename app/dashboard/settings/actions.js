'use server';

import { createClient } from '@/lib/supabase/server';
import { dispatchAlert } from '@/lib/notifications/dispatch';
import { revalidatePath } from 'next/cache';

async function getWorkspace(supabase, userId) {
  const { data } = await supabase.from('workspaces').select('*').eq('owner_id', userId).single();
  return data;
}

export async function addChannel(formData) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Не авторизован' };

  const workspace = await getWorkspace(supabase, user.id);
  if (!workspace) return { success: false, error: 'Workspace не найден' };

  const type = formData.get('type');
  const target = formData.get('target')?.trim();

  if (!type || !target) return { success: false, error: 'Заполните все поля' };

  if (type === 'telegram' && !/^-?\d+$/.test(target)) {
    return { success: false, error: 'Chat ID должен состоять только из цифр' };
  }

  const { error } = await supabase.from('notification_channels').insert({
    workspace_id: workspace.id,
    type,
    target
  });

  if (error) return { success: false, error: error.message };

  revalidatePath('/dashboard/settings');
  return { success: true };
}

export async function deleteChannel(channelId) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Не авторизован' };

  const { error } = await supabase.from('notification_channels').delete().eq('id', channelId);
  if (error) return { success: false, error: error.message };

  revalidatePath('/dashboard/settings');
  return { success: true };
}

export async function toggleChannel(channelId, isActive) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Не авторизован' };

  const { error } = await supabase
    .from('notification_channels')
    .update({ is_active: isActive })
    .eq('id', channelId);

  if (error) return { success: false, error: error.message };

  revalidatePath('/dashboard/settings');
  return { success: true };
}

export async function sendTestNotification(channelId) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Не авторизован' };

  const { data: channel } = await supabase
    .from('notification_channels')
    .select('*')
    .eq('id', channelId)
    .single();

  if (!channel) return { success: false, error: 'Канал не найден' };

  try {
    await dispatchAlert(channel, {
      itemName: 'Тестовое уведомление',
      itemType: 'проверка канала',
      expiresAt: new Date().toISOString().split('T')[0],
      daysLeft: 7
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
