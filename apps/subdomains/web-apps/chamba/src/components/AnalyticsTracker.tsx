'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export function AnalyticsTracker() {
  const pathname = usePathname();
  const trackedPath = useRef<string>('');

  useEffect(() => {
    if (trackedPath.current === pathname) return;
    trackedPath.current = pathname;

    if (typeof window === 'undefined') return;

    const sendPing = () => {
      fetch('/api/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        keepalive: true,
        body: JSON.stringify({
          domain: window.location.hostname,
          path: pathname,
        }),
      }).catch(() => {});
    };

    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }).requestIdleCallback;
    const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;

    if (typeof ric === 'function') {
      const id = ric(sendPing, { timeout: 2500 });
      return () => {
        if (typeof cic === 'function') cic(id);
      };
    }

    const timer = window.setTimeout(sendPing, 1500);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
