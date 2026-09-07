import { sendEmailAlert } from './email';
import { sendTelegramAlert } from './telegram';

export async function dispatchAlert(channel, itemPayload) {
  if (channel.type === 'email') {
    return sendEmailAlert({ to: channel.target, ...itemPayload });
  }

  if (channel.type === 'telegram') {
    return sendTelegramAlert({ chatId: channel.target, ...itemPayload });
  }

  throw new Error(`Неизвестный тип канала: ${channel.type}`);
}
