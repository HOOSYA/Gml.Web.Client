'use client';

import { useEffect, useRef, useState } from 'react';

import { getBuildProgress } from '../lib/buildProgress';

import { Progress } from '@/shared/ui/progress';

/** Seconds one platform took in the previous build on this computer. */
const STORAGE_KEY = 'launcher-build-seconds';

const time = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function BuildProgress({
  logs,
  platforms,
  startedAt,
}: {
  logs: string[] | null;
  platforms: string[];
  startedAt: number;
}) {
  const [now, setNow] = useState(Date.now());
  const previous = useRef(0);
  const highest = useRef(0);

  useEffect(() => {
    previous.current = Number(localStorage.getItem(STORAGE_KEY)) || 0;
    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, []);

  const total = platforms.length;
  const { done, current, stage, fraction } = getBuildProgress(logs, platforms);
  const elapsed = Math.max(0, (now - startedAt) / 1000);

  // Saved after every platform: the last lines of the log may arrive when the bar is already gone.
  useEffect(() => {
    if (done > 0) {
      localStorage.setItem(STORAGE_KEY, String(Math.round((Date.now() - startedAt) / 1000 / done)));
    }
  }, [done, startedAt]);

  if (total === 0) return null;

  // The own speed of this build is known after the first platform, before that the previous build helps.
  const perPlatform = done > 0 ? elapsed / (done + fraction) : previous.current;
  const expected = perPlatform > 0 ? Math.min(0.95, elapsed / (perPlatform * total)) : 0;
  const share = Math.max((done + (current ? fraction : 0)) / total, expected);
  // The bar never goes back.
  highest.current = Math.max(highest.current, Math.min(share, current ? 0.97 : 0.99));
  const left = perPlatform > 0 ? perPlatform * total - elapsed : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-3 text-sm">
        <span>
          {current ? `${current} (${done + 1} из ${total}): ${stage.toLowerCase()}` : `${stage}…`}
        </span>
        <b>{Math.round(highest.current * 100)}%</b>
      </div>
      <Progress value={highest.current * 100} className="h-3" />
      <div className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span>Прошло {time(elapsed)}</span>
        <span>
          {!current && 'Почти готово'}
          {current && perPlatform > 0 && left > 10 && `Осталось примерно ${time(left)}`}
          {current && perPlatform > 0 && left <= 10 && (done > 0 || left > 0) && 'Осталось немного'}
          {current && done === 0 && perPlatform > 0 && left <= 0 && 'Дольше обычного, идёт сборка'}
          {current && perPlatform === 0 && 'Оценка времени появится после первой сборки'}
        </span>
      </div>
    </div>
  );
}
