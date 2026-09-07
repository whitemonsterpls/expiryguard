'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addTrackedItem(formData) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: 'Не авторизован' };

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .single();

  if (!workspace) return { success: false, error: 'Workspace не найден' };

  // Ограничение free-плана — не больше 3 объектов
  if (workspace.plan === 'free') {
    const { count } = await supabase
      .from('tracked_items')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspace.id);

    if (count >= 3) {
      return {
        success: false,
        error: 'На бесплатном плане доступно не больше 3 объектов. Перейдите на Pro для безлимита.'
      };
    }
  }

  const type = formData.get('type');
  const name = formData.get('name');
  const expiresAt = formData.get('expiresAt');
  const autoTracked = formData.get('autoTracked') === 'true';

  if (!type || !name || !expiresAt) {
    return { success: false, error: 'Заполните все поля' };
  }

  const { error } = await supabase.from('tracked_items').insert({
    workspace_id: workspace.id,
    type,
    name,
    expires_at: expiresAt,
    auto_tracked: autoTracked
  });

  if (error) {
    return { success: false, error: 'Не удалось сохранить: ' + error.message };
  }

  revalidatePath('/dashboard');
  return { success: true };
}

export async function deleteTrackedItem(itemId) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: 'Не авторизован' };

  // RLS сам проверит, что объект принадлежит workspace этого пользователя
  const { error } = await supabase.from('tracked_items').delete().eq('id', itemId);

  if (error) return { success: false, error: error.message };

  revalidatePath('/dashboard');
  return { success: true };
}
