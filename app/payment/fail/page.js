import Link from 'next/link';

export default function PaymentFailPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 text-ink">
      <div className="max-w-sm text-center">
        <h1 className="font-display text-2xl mb-3">Платёж не прошёл</h1>
        <p className="text-sm text-muted mb-6">
          Ничего страшного — деньги не списаны. Можно попробовать ещё раз.
        </p>
        <Link href="/dashboard/billing" className="text-sm text-brand underline">
          Попробовать снова
        </Link>
      </div>
    </main>
  );
}
