import { AuthHistoryBaseEntity } from '@/shared/api/contracts';

export const lastAuthDate = (history?: AuthHistoryBaseEntity[]): string | undefined =>
  (history ?? []).reduce<string | undefined>(
    (last, entry) => (!last || new Date(entry.date) > new Date(last) ? entry.date : last),
    undefined,
  );

export const firstAuthDate = (history?: AuthHistoryBaseEntity[]): string | undefined =>
  (history ?? []).reduce<string | undefined>(
    (first, entry) => (!first || new Date(entry.date) < new Date(first) ? entry.date : first),
    undefined,
  );

export const splitLocal = (localAddress?: string): string[] =>
  (localAddress ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

export type SeenValue = { value: string; count: number; last: string };

// Все различные значения из истории входов: сколько раз и когда в последний раз
export const collectSeen = (
  history: AuthHistoryBaseEntity[],
  pick: (entry: AuthHistoryBaseEntity) => (string | undefined)[],
): SeenValue[] => {
  const seen = new Map<string, SeenValue>();

  history.forEach((entry) => {
    pick(entry).forEach((value) => {
      if (!value) return;

      const item = seen.get(value);
      if (!item) {
        seen.set(value, { value, count: 1, last: entry.date });
        return;
      }

      item.count += 1;
      if (new Date(entry.date) > new Date(item.last)) item.last = entry.date;
    });
  });

  return Array.from(seen.values()).sort(
    (a, b) => new Date(b.last).getTime() - new Date(a.last).getTime(),
  );
};

// User-Agent лаунчера содержит "(OS: Microsoft Windows 10.0.22631; X64 ...)"
export const parseOs = (device?: string): string | undefined => {
  const os = device?.match(/OS:\s*([^;)]+)/)?.[1]?.trim();
  if (!os) return undefined;

  const build = Number(os.match(/Windows 10\.0\.(\d+)/)?.[1]);
  if (build) return `Windows ${build >= 22000 ? 11 : 10} (сборка ${build})`;

  return os;
};
