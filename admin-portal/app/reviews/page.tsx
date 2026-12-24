'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';
import AdminLayout from '@/components/AdminLayout';
import logger from '@/lib/logger';

type Show = 'reported' | 'all' | 'hidden';
type Reason = 'offensive' | 'spam' | 'false' | 'other';

interface Review {
  id: string;
  type: 'boutique' | 'dress';
  rating: number;
  review_text: string | null;
  created_at: string;
  hidden_at: string | null;
  dress_title: string | null;
  boutique_name: string | null;
  open_reports: Reason[];
  writer_name: string | null;
  writer_email: string | null;
}

const TABS: { value: Show; label: string; empty: string }[] = [
  { value: 'reported', label: 'Reported', empty: 'No reported reviews waiting for you.' },
  { value: 'all', label: 'All', empty: 'No reviews yet.' },
  { value: 'hidden', label: 'Hidden', empty: 'No hidden reviews.' },
];

const REASON_LABEL: Record<Reason, string> = {
  offensive: 'Offensive',
  spam: 'Spam',
  false: 'False',
  other: 'Other',
};

const BUTTON = 'px-2.5 py-1 rounded-lg text-xs font-medium transition disabled:opacity-40 disabled:cursor-not-allowed';

export default function ReviewsPage() {
  const router = useRouter();
  const [show, setShow] = useState<Show>('reported');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  // Deleting can't be undone, so it takes a second click
  const [confirming, setConfirming] = useState<string | null>(null);

  const getToken = useCallback(async (): Promise<string | null> => {
    const { data: { session } } = await createClient().auth.getSession();
    if (!session) {
      router.push('/login');
      return null;
    }
    return session.access_token;
  }, [router]);

  useEffect(() => {
    // Ignore an answer that arrives after another tab was picked
    let current = true;

    async function load() {
      const token = await getToken();
      if (!token) return;

      const { data, error: fetchError } = await apiFetch<{ data: Review[] | null; error: string | null }>(
        `/api/admin/reviews?show=${show}`,
        {},
        token,
      );
      if (!current) return;

      if (fetchError || !data?.data) {
        logger.error('ReviewsPage: fetch failed', { show, error: fetchError });
        setError(fetchError ?? 'Failed to load reviews');
      } else {
        setReviews(data.data);
      }
      setLoading(false);
    }

    void load();
    return () => {
      current = false;
    };
  }, [show, getToken]);

  function chooseTab(next: Show) {
    if (next === show) return;
    setLoading(true);
    setError(null);
    setConfirming(null);
    setShow(next);
  }

  async function change(review: Review, options: RequestInit): Promise<boolean> {
    setUpdating(review.id);
    setError(null);
    const token = await getToken();
    if (!token) return false;

    const { error: changeError } = await apiFetch(`/api/admin/reviews/${review.type}/${review.id}`, options, token);
    setUpdating(null);
    if (changeError) {
      logger.error('ReviewsPage: change failed', { id: review.id, error: changeError });
      setError(changeError);
      return false;
    }
    return true;
  }

  async function setHidden(review: Review, hidden: boolean) {
    const ok = await change(review, { method: 'PATCH', body: JSON.stringify({ hidden }) });
    if (!ok) return;
    setReviews((prev) =>
      show === 'all'
        ? prev.map((r) =>
            r.id === review.id ? { ...r, hidden_at: hidden ? new Date().toISOString() : null, open_reports: [] } : r,
          )
        : prev.filter((r) => r.id !== review.id),
    );
  }

  async function remove(review: Review) {
    const ok = await change(review, { method: 'DELETE' });
    setConfirming(null);
    if (ok) setReviews((prev) => prev.filter((r) => r.id !== review.id));
  }

  return (
    <AdminLayout title="Reviews">
      <div className="p-6">
        <div className="flex gap-2 mb-4">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => chooseTab(tab.value)}
              aria-pressed={show === tab.value}
              className={`px-3 py-1.5 rounded-lg text-sm transition ${
                show === tab.value ? 'bg-[#C9A96E]/10 text-[#C9A96E] font-medium' : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">{error}</div>
        )}
        {loading && <p className="text-sm text-gray-400">Loading…</p>}
        {!loading && reviews.length === 0 && !error && (
          <p className="text-sm text-gray-400">{TABS.find((tab) => tab.value === show)?.empty}</p>
        )}
        {!loading && (
          <ul className="space-y-3">
            {reviews.map((review) => (
              <li key={review.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-amber-500" aria-label={`${review.rating} out of 5`}>
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(5 - review.rating)}
                  </span>
                  <span className="font-medium text-gray-800">
                    {review.type === 'dress' ? review.dress_title ?? '—' : review.boutique_name ?? '—'}
                  </span>
                  <span className="text-gray-400">
                    {review.type === 'dress' ? `Dress at ${review.boutique_name ?? '—'}` : 'Shop'}
                  </span>
                  {review.hidden_at && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">Hidden</span>
                  )}
                  {review.open_reports.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border bg-red-50 text-red-700 border-red-200">
                      Reported {review.open_reports.length}×:{' '}
                      {[...new Set(review.open_reports)].map((reason) => REASON_LABEL[reason]).join(', ')}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap break-words">
                  {review.review_text ?? <span className="text-gray-400">Stars only, no text</span>}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-gray-400">
                    {[review.writer_name, review.writer_email].filter(Boolean).join(' · ') || 'Unknown writer'} · {new Date(review.created_at).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {confirming === review.id ? (
                      <>
                        <span className="text-xs text-gray-500">Delete for good?</span>
                        <button
                          disabled={updating === review.id}
                          onClick={() => void remove(review)}
                          className={`${BUTTON} bg-red-600 text-white hover:bg-red-700`}
                        >
                          Yes, delete
                        </button>
                        <button
                          disabled={updating === review.id}
                          onClick={() => setConfirming(null)}
                          className={`${BUTTON} bg-gray-100 text-gray-600 hover:bg-gray-200`}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        {review.open_reports.length > 0 && !review.hidden_at && (
                          <button
                            disabled={updating === review.id}
                            onClick={() => void setHidden(review, false)}
                            className={`${BUTTON} bg-green-50 text-green-700 hover:bg-green-100`}
                          >
                            Keep
                          </button>
                        )}
                        <button
                          disabled={updating === review.id}
                          onClick={() => void setHidden(review, !review.hidden_at)}
                          className={`${BUTTON} bg-amber-50 text-amber-700 hover:bg-amber-100`}
                        >
                          {review.hidden_at ? 'Restore' : 'Hide'}
                        </button>
                        <button
                          disabled={updating === review.id}
                          onClick={() => setConfirming(review.id)}
                          className={`${BUTTON} bg-red-50 text-red-700 hover:bg-red-100`}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdminLayout>
  );
}
