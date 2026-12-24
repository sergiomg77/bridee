'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';
import AdminLayout from '@/components/AdminLayout';
import logger from '@/lib/logger';

type Period = 'week' | 'month' | 'all';

interface LikedDress {
  boutique_dress_id: string;
  title: string | null;
  boutique_name: string | null;
  boutique_city: string | null;
  is_active: boolean;
  likes: number;
}

const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
];

const HEADERS = ['#', 'Dress', 'Boutique', 'City', 'Likes'];

export default function MostLikedPage() {
  const router = useRouter();
  const [period, setPeriod] = useState<Period>('week');
  const [dresses, setDresses] = useState<LikedDress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ignore an answer that arrives after another period was picked
    let current = true;

    async function load() {
      const { data: { session } } = await createClient().auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }

      const { data, error: fetchError } = await apiFetch<{ data: LikedDress[] | null; error: string | null }>(
        `/api/admin/most-liked?period=${period}`,
        {},
        session.access_token,
      );
      if (!current) return;

      if (fetchError || !data?.data) {
        logger.error('MostLikedPage: fetch failed', { period, error: fetchError });
        setError(fetchError ?? 'Failed to load likes');
      } else {
        setDresses(data.data);
      }
      setLoading(false);
    }

    void load();
    return () => {
      current = false;
    };
  }, [period, router]);

  function choosePeriod(next: Period) {
    if (next === period) return;
    setLoading(true);
    setError(null);
    setPeriod(next);
  }

  return (
    <AdminLayout title="Most Liked Dresses">
      <div className="p-6">
        <div className="flex gap-2 mb-4">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => choosePeriod(p.value)}
              aria-pressed={period === p.value}
              className={`px-3 py-1.5 rounded-lg text-sm transition ${
                period === p.value
                  ? 'bg-[#C9A96E]/10 text-[#C9A96E] font-medium'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {loading && <p className="text-sm text-gray-400">Loading…</p>}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">
            {error}
          </div>
        )}
        {!loading && !error && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left">
                  {HEADERS.map((header) => (
                    <th key={header} className="px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {dresses.map((d, index) => (
                  <tr key={d.boutique_dress_id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 text-gray-400">{index + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {d.title ?? '—'}
                      {!d.is_active && <span className="ml-2 text-xs font-normal text-gray-400">not listed</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{d.boutique_name ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{d.boutique_city ?? '—'}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{d.likes}</td>
                  </tr>
                ))}
                {dresses.length === 0 && (
                  <tr>
                    <td colSpan={HEADERS.length} className="px-4 py-8 text-center text-sm text-gray-400">
                      No likes in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
