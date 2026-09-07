'use client';

import { useState } from 'react';
import { createUpgradePayment } from './actions';

export default function UpgradeButton({ label = 'Перейти на Pro — 590 ₽/мес' }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleClick() {
    setLoading(true);
    setError('');

    const result = await createUpgradePayment();

    if (result.success) {
      window.location.href = result.url;
    } else {
      setLoading(false);
      setError(result.error);
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="rounded-md bg-brand text-white font-medium px-4 py-2 text-sm hover:bg-brandHover transition-colors disabled:opacity-50"
      >
        {loading ? 'Переходим к оплате…' : label}
      </button>
      {error && <p className="text-sm text-danger mt-2">{error}</p>}
    </div>
  );
}
