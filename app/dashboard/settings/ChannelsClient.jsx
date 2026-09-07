'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addChannel, deleteChannel, toggleChannel, sendTestNotification } from './actions';

const TYPE_LABELS = { email: 'Email', telegram: 'Telegram' };

const inputClass =
  'w-full rounded-md border border-line bg-surface text-ink placeholder-muted/60 px-3 py-2 text-sm outline-none focus:border-brand';

export default function ChannelsClient({ channels, userEmail }) {
  const router = useRouter();
  const [type, setType] = useState('email');
  const [target, setTarget] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [testStatus, setTestStatus] = useState({}); // { [channelId]: 'sending' | 'ok' | 'error:msg' }

  async function handleAdd(e) {
    e.preventDefault();
    setAdding(true);
    setAddError('');

    const formData = new FormData();
    formData.set('type', type);
    formData.set('target', target);

    let result;
    try {
      result = await addChannel(formData);
    } catch (err) {
      setAdding(false);
      setAddError(`Непредвиденная ошибка: ${err.message}`);
      return;
    }

    setAdding(false);

    if (result.success) {
      setTarget('');
      // revalidatePath на сервере не всегда мгновенно обновляет уже
      // смонтированный клиентский компонент — принудительно обновляем
      // данные страницы, чтобы новый канал сразу появился в списке.
      router.refresh();
    } else {
      setAddError(result.error || 'Не удалось добавить канал (сервер не сообщил причину).');
    }
  }

  async function handleTest(channelId) {
    setTestStatus((s) => ({ ...s, [channelId]: 'sending' }));
    const result = await sendTestNotification(channelId);
    setTestStatus((s) => ({
      ...s,
      [channelId]: result.success ? 'ok' : `error:${result.error}`
    }));
  }

  async function handleDelete(channelId) {
    if (!confirm('Удалить этот канал уведомлений?')) return;
    await deleteChannel(channelId);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="border border-line rounded-md p-5 bg-surface">
        <h3 className="text-sm font-medium mb-4">Добавить канал</h3>
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="block text-xs text-muted mb-1.5">Тип канала</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
              <option value="email" className="bg-surface">Email</option>
              <option value="telegram" className="bg-surface">Telegram</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-muted mb-1.5">
              {type === 'email' ? 'Email-адрес' : 'Chat ID (только цифры)'}
            </label>
            <input
              type="text"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={type === 'email' ? userEmail || 'you@example.com' : '123456789'}
              className={inputClass}
            />
            {type === 'telegram' && (
              <p className="text-xs text-muted mt-1.5">
                Не знаете свой Chat ID? Инструкция ниже, в разделе "Как подключить Telegram".
              </p>
            )}
          </div>

          {addError && <p className="text-sm text-danger">{addError}</p>}

          <button
            type="submit"
            disabled={adding}
            className="rounded-md bg-brand text-white font-medium px-4 py-2 text-sm hover:bg-brandHover transition-colors disabled:opacity-50"
          >
            {adding ? 'Добавляем…' : 'Добавить канал'}
          </button>
        </form>
      </div>

      <div>
        <h3 className="text-sm font-medium mb-3">Ваши каналы</h3>
        {channels.length === 0 ? (
          <p className="text-sm text-muted">Пока не добавлено ни одного канала.</p>
        ) : (
          <ul>
            {channels.map((channel) => {
              const status = testStatus[channel.id];
              return (
                <li
                  key={channel.id}
                  className="border-t border-line py-4 text-sm last:border-b"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium">{TYPE_LABELS[channel.type]}</span>
                      <span className="text-muted ml-2 font-mono">{channel.target}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleTest(channel.id)}
                        disabled={status === 'sending'}
                        className="text-xs rounded-md border border-line px-2.5 py-1 hover:border-brand disabled:opacity-40"
                      >
                        {status === 'sending' ? 'Отправляем…' : 'Тест'}
                      </button>
                      <button
                        onClick={() => handleDelete(channel.id)}
                        className="text-muted hover:text-danger text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  {status === 'ok' && (
                    <p className="text-xs text-ok mt-2">✓ Тестовое уведомление отправлено</p>
                  )}
                  {status?.startsWith('error:') && (
                    <p className="text-xs text-danger mt-2">{status.slice(6)}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
