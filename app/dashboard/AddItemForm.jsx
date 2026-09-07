'use client';

import { useState } from 'react';
import { addTrackedItem } from './actions';

const TYPE_LABELS = {
  domain: 'Домен',
  ssl: 'SSL-сертификат',
  subscription: 'Подписка',
  contract: 'Контракт',
  license: 'Лицензия'
};

const inputClass =
  'w-full rounded-md border border-line bg-surface text-ink placeholder-muted/60 px-3 py-2 text-sm outline-none focus:border-brand';

export default function AddItemForm({ onClose }) {
  const [type, setType] = useState('domain');
  const [name, setName] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [autoTracked, setAutoTracked] = useState(false);

  const [whoisStatus, setWhoisStatus] = useState('idle'); // idle | loading | error
  const [whoisError, setWhoisError] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  async function handleWhoisLookup() {
    if (!name) return;
    setWhoisStatus('loading');
    setWhoisError('');

    try {
      const res = await fetch('/api/whois-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: name })
      });

      // Если сервер вернул не JSON (например, HTML-страницу ошибки) —
      // не пытаемся парсить как JSON вслепую, а показываем внятную причину
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setWhoisStatus('error');
        setWhoisError(`Сервер ответил неожиданно (код ${res.status}). Введите дату вручную.`);
        return;
      }

      const data = await res.json();

      if (data.success) {
        setExpiresAt(data.expiresAt);
        setAutoTracked(true);
        setWhoisStatus('idle');
      } else {
        setWhoisStatus('error');
        setWhoisError(data.error);
      }
    } catch (err) {
      setWhoisStatus('error');
      setWhoisError(`Ошибка запроса: ${err.message}. Введите дату вручную.`);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError('');

    const formData = new FormData();
    formData.set('type', type);
    formData.set('name', name);
    formData.set('expiresAt', expiresAt);
    formData.set('autoTracked', String(autoTracked));

    const result = await addTrackedItem(formData);

    setSaving(false);

    if (result.success) {
      onClose();
    } else {
      setSaveError(result.error);
    }
  }

  return (
    <div className="border border-line rounded-md p-5 mb-6 bg-surface">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-muted mb-1.5">Тип объекта</label>
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setAutoTracked(false);
              setWhoisStatus('idle');
            }}
            className={inputClass}
          >
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value} className="bg-surface text-ink">
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-muted mb-1.5">
            {type === 'domain' ? 'Домен (например, example.com)' : 'Название'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setAutoTracked(false);
            }}
            placeholder={type === 'domain' ? 'example.com' : 'Adobe Creative Cloud'}
            className={inputClass}
          />
        </div>

        {type === 'domain' && (
          <div>
            <button
              type="button"
              onClick={handleWhoisLookup}
              disabled={!name || whoisStatus === 'loading'}
              className="text-sm rounded-md border border-line px-3 py-1.5 hover:border-brand disabled:opacity-40"
            >
              {whoisStatus === 'loading' ? 'Ищем дату… (может занять до 15 сек)' : '🔍 Определить дату автоматически'}
            </button>
            {whoisStatus === 'error' && (
              <p className="text-xs text-warn mt-1.5">{whoisError}</p>
            )}
            {autoTracked && expiresAt && (
              <p className="text-xs text-ok mt-1.5">
                ✓ Дата определена автоматически: {expiresAt}
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs text-muted mb-1.5">Дата истечения</label>
          <input
            type="date"
            required
            value={expiresAt}
            onChange={(e) => {
              setExpiresAt(e.target.value);
              setAutoTracked(false);
            }}
            className={inputClass}
          />
        </div>

        {saveError && <p className="text-sm text-danger">{saveError}</p>}

        <div className="flex gap-2 pt-3 mt-1 border-t border-line">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-brand text-white font-medium px-4 py-2 text-sm hover:bg-brandHover transition-colors disabled:opacity-50 mt-3"
          >
            {saving ? 'Сохраняем…' : 'Добавить'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line px-4 py-2 text-sm hover:border-brand mt-3"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
