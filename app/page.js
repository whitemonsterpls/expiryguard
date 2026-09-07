import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import { createClient } from '@/lib/supabase/server';

export default async function Home() {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  return (
    <main className="text-ink">
      {/* Шапка */}
      <header className="max-w-3xl mx-auto px-6 py-6 flex items-center justify-between border-b border-line">
        <Link href="/" className="font-display text-lg">ExpiryGuard</Link>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          {user ? (
            <Link href="/dashboard" className="text-sm text-muted hover:text-ink">
              В личный кабинет
            </Link>
          ) : (
            <Link href="/login" className="text-sm text-muted hover:text-ink">
              Войти
            </Link>
          )}
        </div>
      </header>

      {/* Герой — левое выравнивание, без центрирования */}
      <section className="max-w-3xl mx-auto px-6 pt-20 pb-16 animate-hero">
        <h1 className="font-display text-4xl sm:text-5xl leading-[1.15] mb-6 max-w-2xl">
          Забыли продлить домен?
          <br />
          Клиент уже написал, что сайт лежит.
        </h1>
        <p className="text-muted text-lg mb-8 max-w-md leading-relaxed">
          ExpiryGuard следит за сроками доменов, SSL-сертификатов и подписок
          вместо вас — и предупреждает за 30, 14 и 7 дней до того, как станет поздно.
        </p>
        <Link
          href={user ? '/dashboard' : '/login'}
          className="inline-block rounded-md bg-brand text-white font-medium px-5 py-3 text-sm hover:bg-brandHover transition-colors"
        >
          {user ? 'В личный кабинет' : 'Добавить первый домен бесплатно'}
        </Link>
        <p className="text-xs text-muted font-mono mt-3">без карты · 30 секунд</p>
      </section>

      {/* Блок боли */}
      <section className="max-w-3xl mx-auto px-6 py-14 border-t border-line">
        <p className="text-ink/80 leading-relaxed max-w-xl">
          Один просроченный домен — это не мелкая накладка. Это упавший сайт,
          злой клиент, а иногда и потеря самого домена, если его перехватят.
          SSL истёк — браузер пугает посетителей предупреждением. Забытая
          подписка списала деньги за то, чем вы уже не пользуетесь. Каждый раз
          кажется, что это единственный случай — пока не случается снова.
        </p>
      </section>

      {/* Как это работает — последовательность, поэтому нумерация уместна */}
      <section className="max-w-3xl mx-auto px-6 py-14 border-t border-line">
        <h2 className="font-display text-2xl mb-8">Как это работает</h2>
        <ol className="max-w-xl">
          <li className="flex gap-5 py-4 border-t border-line">
            <span className="font-mono text-sm text-muted pt-0.5">01</span>
            <p className="text-ink/80">
              Введите домен — мы сами найдём дату истечения через WHOIS.
            </p>
          </li>
          <li className="flex gap-5 py-4 border-t border-line">
            <span className="font-mono text-sm text-muted pt-0.5">02</span>
            <p className="text-ink/80">
              Настройте, куда слать напоминания: почта или Telegram.
            </p>
          </li>
          <li className="flex gap-5 py-4 border-t border-b border-line">
            <span className="font-mono text-sm text-muted pt-0.5">03</span>
            <p className="text-ink/80">
              Живите спокойно — мы предупредим за месяц, за две недели и за день.
            </p>
          </li>
        </ol>
      </section>

      {/* Для агентств — минималистичная врезка вместо карточки с тенью */}
      <section className="max-w-3xl mx-auto px-6 py-14 border-t border-line">
        <div className="max-w-xl border-l-2 border-brand pl-5">
          <p className="text-ink/80">
            <span className="font-medium text-ink">Ведёте сайты для нескольких клиентов? </span>
            Один общий дашборд покажет, что горит красным, прежде чем это заметит клиент.
          </p>
        </div>
      </section>

      {/* Финальный CTA */}
      <section className="max-w-3xl mx-auto px-6 py-16 border-t border-line">
        <p className="text-muted mb-6 max-w-md">
          Просроченный домен стоит дороже, чем месяц подписки.
        </p>
        <Link
          href={user ? '/dashboard' : '/login'}
          className="inline-block rounded-md bg-brand text-white font-medium px-5 py-3 text-sm hover:bg-brandHover transition-colors"
        >
          {user ? 'В личный кабинет' : 'Начать бесплатно'}
        </Link>
      </section>

      <footer className="max-w-3xl mx-auto px-6 py-8 text-xs text-muted font-mono border-t border-line">
        ExpiryGuard · {new Date().getFullYear()}
      </footer>
    </main>
  );
}
