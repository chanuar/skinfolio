import { useEffect, useEffectEvent, useState } from 'react';
import { fetchEmporium } from '../api/ownership';
import { activeEmporium } from '../model/emporium';
import type { EmporiumGroup } from '../model/types';

export function useEmporium(onClose: () => void) {
  const [sale, setSale] = useState<ReturnType<typeof activeEmporium> | null>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    let groups: EmporiumGroup[] = [];
    let cancelled = false;
    let pending = false;
    let boundary: number;

    function update() {
      window.clearTimeout(boundary);
      const now = Date.now();
      const active = activeEmporium(groups, now);
      setSale(active.prices.size ? active : null);
      if (!active.prices.size) close();

      const next = groups.reduce(
        (time, group) => (group.startsAt > now ? Math.min(time, group.startsAt) : time),
        active.endsAt,
      );
      if (Number.isFinite(next)) {
        boundary = window.setTimeout(update, Math.min(next - now, 2_147_483_647));
      }
    }

    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      const data = await fetchEmporium().catch(() => null);
      pending = false;
      if (cancelled || !data) return;
      groups = data;
      update();
    }

    void refresh();
    const timer = window.setInterval(refresh, 5 * 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.clearTimeout(boundary);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return sale;
}
