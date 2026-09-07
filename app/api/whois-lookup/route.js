import whois from 'whois-json';
import { createClient } from '@/lib/supabase/server';

// WHOIS-ответы сильно отличаются по структуре в зависимости от домена:
// иногда это один объект, иногда массив записей (от нескольких серверов —
// реестра и регистратора), а имя поля с датой истечения тоже не всегда
// одинаковое. Международные реестры (.com, .org, .net) обычно используют
// "expiryDate" / "expirationDate". Российские реестры (.ru, .рф) отдают
// дату под полем "paid-till" (буквально "оплачено до"), у других зон
// встречаются варианты "valid until" / "renewal date". Поэтому ищем по
// любому ключу, который похож на один из этих вариантов, а не по одному
// жёсткому названию.
const EXPIRY_KEY_PATTERN = /expir|paid.?till|valid.?until|renewal.?date|free.?date/i;

function findExpiryDate(result) {
  const records = Array.isArray(result) ? result : [result];

  for (const record of records) {
    if (!record || typeof record !== 'object') continue;

    for (const [key, value] of Object.entries(record)) {
      if (!value) continue;
      if (!EXPIRY_KEY_PATTERN.test(key)) continue;

      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  return null;
}

export async function POST(request) {
  try {
    const supabase = createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ success: false, error: 'Не авторизован' }, { status: 401 });
    }

    const { domain } = await request.json();

    if (!domain || typeof domain !== 'string') {
      return Response.json({ success: false, error: 'Не указан домен' }, { status: 400 });
    }

    const cleanDomain = domain
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    const whoisPromise = whois(cleanDomain);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('WHOIS-сервер не ответил за 10 секунд')), 10000)
    );

    const result = await Promise.race([whoisPromise, timeoutPromise]);

    const expiresAt = findExpiryDate(result);

    if (!expiresAt) {
      // Логируем сырой ответ в терминал — пригодится, если и это не поможет
      console.log('[whois-lookup] raw result without recognizable expiry field:', JSON.stringify(result, null, 2));

      return Response.json({
        success: false,
        error: 'Дата истечения не найдена в WHOIS-ответе. Введите дату вручную.'
      });
    }

    return Response.json({
      success: true,
      expiresAt: expiresAt.toISOString().split('T')[0]
    });
  } catch (err) {
    console.error('[whois-lookup] error:', err);

    return Response.json({
      success: false,
      error: `Не удалось получить WHOIS-данные (${err.message}). Введите дату вручную.`
    });
  }
}
