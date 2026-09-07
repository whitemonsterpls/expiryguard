'use client';

import { useState } from 'react';
import AddItemForm from './AddItemForm';
import ItemCard from './ItemCard';

export default function DashboardClient({ items, canAddMore }) {
  const [showForm, setShowForm] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-sm text-muted font-mono">
          {items.length} {items.length === 1 ? 'объект' : 'объекта(ов)'} отслеживается
        </h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            disabled={!canAddMore}
            className="rounded-md bg-brand text-white text-sm font-medium px-4 py-2 hover:bg-brandHover transition-colors disabled:opacity-40"
            title={!canAddMore ? 'Лимит бесплатного плана — 3 объекта' : undefined}
          >
            + Добавить объект
          </button>
        )}
      </div>

      {!canAddMore && !showForm && (
        <p className="text-xs text-warn mb-4">
          Достигнут лимит бесплатного плана (3 объекта). Удалите что-то ненужное или перейдите на Pro.
        </p>
      )}

      {showForm && <AddItemForm onClose={() => setShowForm(false)} />}

      {items.length === 0 ? (
        <div className="border border-dashed border-line rounded-md p-10 text-center">
          <p className="text-muted">
            Пока ничего не отслеживается. Добавьте первый домен, сертификат или подписку.
          </p>
        </div>
      ) : (
        <ul>
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </ul>
      )}
    </>
  );
}
