'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, CheckCircle2, X } from 'lucide-react';

const IDLE_POLL_MS = 15000;
const ACTIVE_POLL_MS = 5000;
const DONE_BANNER_MS = 8000;

export const DeployStatusBanner: React.FC = () => {
  const [updating, setUpdating] = useState(false);
  const [justFinished, setJustFinished] = useState(false);
  const wasUpdatingRef = useRef(false);

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let doneTimerId: ReturnType<typeof setTimeout> | null = null;
    let isMounted = true;
    let controller: AbortController | null = null;

    const scheduleNext = (isCurrentlyUpdating: boolean) => {
      if (!isMounted) return;
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(checkStatus, isCurrentlyUpdating ? ACTIVE_POLL_MS : IDLE_POLL_MS);
    };

    const checkStatus = async () => {
      if (!isMounted) return;
      if (document.visibilityState === 'hidden') {
        scheduleNext(wasUpdatingRef.current);
        return;
      }

      controller?.abort();
      controller = new AbortController();

      let nextUpdating = wasUpdatingRef.current;
      try {
        const res = await fetch('/api/deploy-status', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { updating?: boolean };
          nextUpdating = Boolean(data?.updating);
        }
      } catch {
        // خطاهای موقت شبکه یا لغو درخواست نادیده گرفته می‌شوند
      }

      if (!isMounted) return;

      if (wasUpdatingRef.current && !nextUpdating) {
        setJustFinished(true);
        if (doneTimerId) clearTimeout(doneTimerId);
        doneTimerId = setTimeout(() => {
          if (isMounted) setJustFinished(false);
        }, DONE_BANNER_MS);
      } else if (nextUpdating) {
        setJustFinished(false);
      }

      wasUpdatingRef.current = nextUpdating;
      setUpdating(nextUpdating);
      scheduleNext(nextUpdating);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkStatus();
      }
    };

    checkStatus();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      controller?.abort();
      if (timerId) clearTimeout(timerId);
      if (doneTimerId) clearTimeout(doneTimerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  if (!updating && !justFinished) {
    return null;
  }

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-1.5rem)] max-w-md no-print animate-in fade-in slide-in-from-top-3 duration-200"
    >
      {updating ? (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-lg backdrop-blur-md bg-amber-50/95 border-amber-300/80 text-amber-950 dark:bg-slate-900/95 dark:border-amber-500/40 dark:text-amber-100">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold leading-snug">
              سیستم در حال به‌روزرسانی است...
            </p>
            <p className="text-[11px] opacity-80 leading-relaxed mt-0.5">
              ممکن است چند دقیقه زمان ببرد؛ پس از پایان به‌صورت خودکار اعلام می‌شود.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-lg backdrop-blur-md bg-emerald-50/95 border-emerald-300/80 text-emerald-950 dark:bg-slate-900/95 dark:border-emerald-500/40 dark:text-emerald-100">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold leading-snug">
              به‌روزرسانی سیستم با موفقیت انجام شد
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shrink-0 cursor-pointer"
          >
            بارگذاری مجدد
          </button>
          <button
            type="button"
            onClick={() => setJustFinished(false)}
            aria-label="بستن اعلان"
            className="p-1 rounded-lg opacity-70 hover:opacity-100 transition-opacity shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
