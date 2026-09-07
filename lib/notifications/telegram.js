export async function sendTelegramAlert({ chatId, itemName, itemType, expiresAt, daysLeft }) {
  const urgency = daysLeft <= 1 ? '🔴' : daysLeft <= 7 ? '🟡' : '🟢';
  const daysText =
    daysLeft === 1 ? 'завтра' : daysLeft === 0 ? 'сегодня' : `через ${daysLeft} дн.`;

  const text = `${urgency} *${itemName}*\n${itemType} истекает *${daysText}* (${expiresAt})`;

  const res = await fetch(
    `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown'
      })
    }
  );

  const data = await res.json();

  if (!data.ok) {
    throw new Error(data.description || 'Telegram API вернул ошибку');
  }

  return data;
}
