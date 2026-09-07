import crypto from 'crypto';

function md5(str) {
  return crypto.createHash('md5').update(str).digest('hex');
}

// Пользовательские параметры (Shp_...) должны участвовать в подписи
// в алфавитном порядке — так требует протокол RoboKassa.
function shpString(shpParams = {}) {
  return Object.keys(shpParams)
    .sort()
    .map((key) => `Shp_${key}=${shpParams[key]}`)
    .join(':');
}

// Ссылка на оплату для первого (и любого повторного вручную) платежа.
// Подпись: MD5(MerchantLogin:OutSum:InvId:Password1[:Shp_...])
export function buildPaymentUrl({ outSum, invId, description, shpParams = {} }) {
  const login = process.env.ROBOKASSA_MERCHANT_LOGIN;
  const password1 = process.env.ROBOKASSA_PASSWORD1;

  const shp = shpString(shpParams);
  const base = `${login}:${outSum}:${invId}:${password1}`;
  const signature = md5(shp ? `${base}:${shp}` : base);

  const params = new URLSearchParams({
    MerchantLogin: login,
    OutSum: String(outSum),
    InvId: String(invId),
    Description: description,
    SignatureValue: signature
  });

  for (const [key, value] of Object.entries(shpParams)) {
    params.set(`Shp_${key}`, value);
  }

  if (process.env.ROBOKASSA_TEST_MODE === 'true') {
    params.set('IsTest', '1');
  }

  return `https://auth.robokassa.ru/Merchant/Index.aspx?${params.toString()}`;
}

// Проверка подписи входящего ResultURL-запроса от RoboKassa.
// Подпись здесь считается с ДРУГИМ паролем (Password2) и БЕЗ MerchantLogin:
// MD5(OutSum:InvId:Password2[:Shp_...])
export function verifyResultSignature({ outSum, invId, signature, shpParams = {} }) {
  const password2 = process.env.ROBOKASSA_PASSWORD2;
  const shp = shpString(shpParams);
  const base = `${outSum}:${invId}:${password2}`;
  const expected = md5(shp ? `${base}:${shp}` : base);
  return expected.toLowerCase() === String(signature).toLowerCase();
}
