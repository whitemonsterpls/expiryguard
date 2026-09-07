'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteTrackedItem } from './actions';

const TYPE_LABELS = {
  domain: 'Домен',
  ssl: 'SSL',
  subscription: 'Подписка',
  contract: 'Контракт',
  license: 'Лицензия'
};

function getStatus(expiresAt) {
  const days = Math.ceil((new Date(expiresAt) - new Date()) / (1000 * 60 * 60 * 24));

  if (days < 0) return { color: 'text-danger', dot: 'bg-danger', label: 'Истекло' };
  if (days <= 7) return { color: 'text-danger', dot: 'bg-danger', label: `${days} дн.` };
  if (days <= 30) return { color: 'text-warn', dot: 'bg-warn', label: `${days} дн.` };
  return { color: 'text-ok', dot: 'bg-ok', label: `${days} дн.` };
}

export default function ItemCard({ item }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const status = getStatus(item.expires_at);

  async function handleDelete() {
    if (!confirm(`Удалить "${item.name}" из отслеживания?`)) return;
    setDeleting(true);
    setError('');

    const result = await deleteTrackedItem(item.id);

    if (result?.success === false) {
      setDeleting(false);
      setError(result.error || 'Не удалось удалить');
      return;
    }

    router.refresh();
  }

  return (
    <li className="py-4 border-t border-line last:border-b animate-item-in">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status.dot}`} />
          <div className="min-w-0">
            <div className="font-medium truncate">{item.name}</div>
            <div className="text-xs text-muted">
              {TYPE_LABELS[item.type] || item.type}
              {item.auto_tracked && ' · авто'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <div className="text-right">
            <div className={`font-mono text-sm ${status.color}`}>{status.label}</div>
            <div className="text-xs text-muted font-mono">{item.expires_at}</div>
          </div>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-muted hover:text-danger text-xs disabled:opacity-40"
          >
            {deleting ? '…' : '✕'}
          </button>
        </div>
      </div>
      {error && <p className="text-xs text-danger mt-2">{error}</p>}
    </li>
  );
}
