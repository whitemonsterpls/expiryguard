import { Resend } from 'resend';

// Клиент создаём внутри каждой функции, а не при загрузке модуля — иначе
// сборка на Vercel падает, если переменные окружения ещё не добавлены
// в момент самого первого деплоя (Resend бросает ошибку сразу же, если
// ключ пустой, даже если сам вызов send() ещё не происходит).
function getResendClient() {
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendEmailAlert({ to, itemName, itemType, expiresAt, daysLeft }) {
  const urgency = daysLeft <= 1 ? '🔴' : daysLeft <= 7 ? '🟡' : '🟢';
  const daysText =
    daysLeft === 1 ? 'завтра' : daysLeft === 0 ? 'сегодня' : `через ${daysLeft} дн.`;

  return getResendClient().emails.send({
    from: 'ExpiryGuard <onboarding@resend.dev>',
    to,
    subject: `${urgency} ${itemName} истекает ${daysText}`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px;">
        <h2>${urgency} ${itemName}</h2>
        <p><b>${itemType}</b> истекает <b>${daysText}</b> (${expiresAt}).</p>
        <p style="color: #888; font-size: 13px;">Это письмо от ExpiryGuard — сервиса, который следит за сроками вместо вас.</p>
      </div>
    `
  });
}

export async function sendRenewalReminderEmail({ to, daysLeft }) {
  const daysText = daysLeft === 1 ? 'завтра' : `через ${daysLeft} дн.`;
  const renewUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/billing`;

  return getResendClient().emails.send({
    from: 'ExpiryGuard <onboarding@resend.dev>',
    to,
    subject: `Подписка ExpiryGuard Pro истекает ${daysText}`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px;">
        <h2>Подписка истекает ${daysText}</h2>
        <p>Чтобы не потерять доступ к безлимитному отслеживанию, продлите подписку.</p>
        <p>
          <a href="${renewUrl}" style="background:#111;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;display:inline-block;">
            Продлить подписку
          </a>
        </p>
        <p style="color: #888; font-size: 13px;">Если не продлить, план автоматически вернётся на Free после истечения срока.</p>
      </div>
    `
  });
}
