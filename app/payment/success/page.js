import Link from 'next/link';

export default function PaymentSuccessPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 text-ink">
      <div className="max-w-sm text-center">
        <h1 className="font-display text-2xl mb-3">✓ Спасибо!</h1>
        <p className="text-sm text-muted mb-6">
          Платёж принят. Подтверждение от банка обычно приходит в течение пары минут —
          план обновится автоматически, обновлять страницу вручную не нужно.
        </p>
        <Link href="/dashboard/billing" className="text-sm text-brand underline">
          Вернуться к тарифу
        </Link>
      </div>
    </main>
  );
}
