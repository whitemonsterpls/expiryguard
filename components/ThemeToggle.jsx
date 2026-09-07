'use client';

import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Реальное состояние темы известно только в браузере (localStorage
  // и системные настройки недоступны на сервере) — поэтому первый рендер
  // на сервере всегда "пустой", а после монтирования подтягиваем факт.
  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // localStorage может быть недоступен (приватный режим и т.п.) —
      // тема просто не сохранится между визитами, не критично
    }
  }

  if (!mounted) {
    return <span className="w-8 h-8 inline-block" aria-hidden="true" />;
  }

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      className="w-8 h-8 flex items-center justify-center rounded-md border border-line text-muted hover:text-ink hover:border-brand transition-colors"
    >
      {isDark ? (
        <svg key="sun" className="animate-toggle-pop" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8L6 18M18 6l1.8-1.8" />
        </svg>
      ) : (
        <svg key="moon" className="animate-toggle-pop" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7Z" />
        </svg>
      )}
    </button>
  );
}
