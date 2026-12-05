'use client';

import React, { useState } from 'react';

import { formatDate } from '../lib/format';

import { Confirm, QueryState } from './Shared';

import { useAdminAction, useAdminQuery } from '@/shared/hooks/useAdmin';
import {
  adminService,
  TDiagnosis,
  TErrorEvent,
  TSeverity,
  TSide,
} from '@/shared/services/AdminService';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

const SEVERITY: Record<TSeverity, { label: string; className: string }> = {
  Critical: { label: 'Критично', className: 'bg-red-600 text-white' },
  Error: { label: 'Ошибка', className: 'bg-orange-500 text-white' },
  Warning: { label: 'Предупреждение', className: 'bg-yellow-400 text-black' },
  Noise: { label: 'Можно не обращать внимания', className: 'bg-muted text-muted-foreground' },
};

const SIDE: Record<TSide, string> = {
  Unknown: 'Сторона не ясна',
  PlayerDevice: 'Компьютер игрока',
  Network: 'Связь',
  Server: 'Сервер',
  GameFiles: 'Файлы игры',
  Auth: 'Авторизация',
  LauncherCode: 'Код лаунчера',
  ServerCode: 'Код сервера',
};

const DETAILS: Record<string, string> = {
  player: 'Ник',
  profile: 'Профиль',
  'game.version': 'Версия игры',
  'ram.auto': 'Авто-память',
  'ram.setting_mb': 'Память в настройках, МБ',
  'ram.requested_mb': 'Запрошено памяти, МБ',
  'ram.total_mb': 'Всего памяти, МБ',
  'disk.free_gb': 'Свободно на диске, ГБ',
  'game.folder': 'Папка игры',
  'os.description': 'Система',
  'os.arch': 'Разрядность',
  'cpu.threads': 'Потоков процессора',
  culture: 'Язык системы',
  'launcher.memory_mb': 'Память лаунчера, МБ',
  'launcher.uptime_s': 'Лаунчер работал, с',
};

export const Marks = ({ diagnosis, source }: { diagnosis: TDiagnosis; source?: string }) => (
  <span className="flex flex-wrap items-center gap-2">
    <Badge className={SEVERITY[diagnosis.severity].className}>
      {SEVERITY[diagnosis.severity].label}
    </Badge>
    <Badge variant="outline">{SIDE[diagnosis.side]}</Badge>
    {source && <Badge variant="secondary">отчёт: {source.toLowerCase()}</Badge>}
  </span>
);

export const Explanation = ({ diagnosis }: { diagnosis: TDiagnosis }) => (
  <div className="flex flex-col gap-1 text-sm">
    <p>{diagnosis.explanation}</p>
    <p>
      <b>Что делать:</b> {diagnosis.action}
    </p>
    {diagnosis.location && (
      <p className="break-all">
        <b>Где в коде:</b> <span className="font-mono text-xs">{diagnosis.location}</span>
        {diagnosis.component && ` — репозиторий ${diagnosis.component}`}
      </p>
    )}
  </div>
);

const Fact = ({ name, value }: { name: string; value?: React.ReactNode }) =>
  value ? (
    <div className="flex gap-2">
      <dt className="shrink-0 text-muted-foreground">{name}:</dt>
      <dd className="break-all">{value}</dd>
    </div>
  ) : null;

export const Report = ({ report }: { report: TErrorEvent }) => (
  <details className="rounded-md border p-3 text-sm">
    <summary className="cursor-pointer">
      {formatDate(report.date)} · {report.details.player ?? report.players[0]?.name ?? '—'} ·{' '}
      {report.pcName} · {report.os}
    </summary>
    <dl className="mt-3 grid gap-1 md:grid-cols-2">
      <Fact name="Компьютер" value={report.pcName} />
      <Fact name="Учётка Windows" value={report.windowsUser} />
      <Fact name="IP" value={report.ip} />
      <Fact name="Система" value={report.os} />
      <Fact name=".NET" value={report.runtime} />
      <Fact name="Версия лаунчера" value={report.release} />
      <Fact name="Доступно памяти, ГБ" value={report.memoryGb} />
      {Object.entries(report.details)
        .filter(([name]) => name !== 'log.tail' && name !== '_watch')
        .map(([name, value]) => (
          <Fact key={name} name={DETAILS[name] ?? name} value={value} />
        ))}
    </dl>
    {report.details['log.tail'] && (
      <details className="mt-2">
        <summary className="cursor-pointer">Лог игры перед ошибкой</summary>
        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">
          {report.details['log.tail']}
        </pre>
      </details>
    )}
    {report.players.map((player) => (
      <p key={player.name} className="mt-2 break-all">
        <b>{player.name}</b> (найден по: {player.matchedBy}
        {player.matchedBy === 'IP' && ', это догадка'}) · последний вход{' '}
        {formatDate(player.lastAuth)} · учёток на этом компьютере: {player.machineAccounts}
        {player.isBanned && ' · заблокирован'}
        {player.hwid && <span className="block font-mono text-xs">HWID {player.hwid}</span>}
      </p>
    ))}
  </details>
);

function Details({ id, days, onClose }: { id: string; days: number; onClose: () => void }) {
  const query = useAdminQuery(['error', id, days], () => adminService.error(id, days));
  const [confirming, setConfirming] = useState(false);
  const remove = useAdminAction(() => adminService.removeError(id, days), onClose);
  const data = query.data;

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data?.group.diagnosis.title ?? 'Ошибка'}</DialogTitle>
        </DialogHeader>
        <QueryState isPending={query.isPending} error={query.error} />
        {data && (
          <div className="flex min-w-0 flex-col gap-4">
            <Marks diagnosis={data.group.diagnosis} source={data.group.source} />
            <Explanation diagnosis={data.group.diagnosis} />
            <p className="break-all font-mono text-xs">
              {data.group.type}: {data.group.message}
            </p>
            <details>
              <summary className="cursor-pointer text-sm font-medium">Стек вызовов</summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs">
                {data.stackTrace || 'Стека в отчёте нет'}
              </pre>
            </details>
            <p className="text-sm font-medium">
              Отчётов: {data.group.count}, компьютеров: {data.group.devices}
            </p>
            {data.events.map((report) => (
              <Report key={report.id} report={report} />
            ))}
            <div>
              <Button variant="outline" onClick={() => setConfirming(true)}>
                Решено — убрать эти отчёты
              </Button>
            </div>
          </div>
        )}
        <Confirm
          open={confirming}
          title="Убрать отчёты этой ошибки?"
          action="Убрать"
          description="Остальные ошибки останутся. Если проблема повторится, она появится снова."
          onClose={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            remove.mutate(undefined);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ErrorsPanel() {
  const [days, setDays] = useState(30);
  const [severity, setSeverity] = useState('problems');
  const [side, setSide] = useState('all');
  const [opened, setOpened] = useState<string>();
  const query = useAdminQuery(['errors', days], () => adminService.errors(days));

  const groups = query.data?.filter(
    ({ diagnosis }) =>
      (severity === 'all' ||
        (severity === 'problems'
          ? diagnosis.severity !== 'Noise'
          : diagnosis.severity === severity)) &&
      (side === 'all' || diagnosis.side === side),
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Select value={String(days)} onValueChange={(value) => setDays(Number(value))}>
          <SelectTrigger className="w-40" aria-label="Период">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">За сутки</SelectItem>
            <SelectItem value="7">За неделю</SelectItem>
            <SelectItem value="30">За месяц</SelectItem>
            <SelectItem value="365">За год</SelectItem>
          </SelectContent>
        </Select>
        <Select value={severity} onValueChange={setSeverity}>
          <SelectTrigger className="w-52" aria-label="Серьёзность">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="problems">Всё, кроме шума</SelectItem>
            <SelectItem value="all">Всё</SelectItem>
            <SelectItem value="Critical">Критичные</SelectItem>
            <SelectItem value="Error">Ошибки</SelectItem>
            <SelectItem value="Warning">Предупреждения</SelectItem>
          </SelectContent>
        </Select>
        <Select value={side} onValueChange={setSide}>
          <SelectTrigger className="w-52" aria-label="На чьей стороне">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Любая сторона</SelectItem>
            {Object.entries(SIDE).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QueryState isPending={query.isPending} error={query.error} />
      {groups?.length === 0 && (
        <p className="text-sm text-muted-foreground">Ошибок по этим условиям нет.</p>
      )}
      {groups?.map((group) => (
        <Card key={group.key}>
          <CardContent className="flex flex-col gap-2 pt-4">
            <Marks diagnosis={group.diagnosis} source={group.source} />
            <h3 className="font-semibold">{group.diagnosis.title}</h3>
            <Explanation diagnosis={group.diagnosis} />
            <p className="line-clamp-2 break-all font-mono text-xs text-muted-foreground">
              {group.type}: {group.message}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span>
                отчётов: {group.count}
                {group.repeats > 0 && ` (+${group.repeats} повторов)`} · компьютеров:{' '}
                {group.devices} · последний {formatDate(group.lastSeen)}
              </span>
              <Button size="sm" variant="outline" onClick={() => setOpened(group.key)}>
                Кто и на чём
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {opened && <Details id={opened} days={days} onClose={() => setOpened(undefined)} />}
    </div>
  );
}

export function ServerEvents() {
  const query = useAdminQuery(['server-events'], adminService.serverEvents);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Сообщения самого сервера: сборка профилей, лаунчера и тому подобное.
      </p>
      <QueryState isPending={query.isPending} error={query.error} />
      {query.data?.map((event, index) => (
        <Card key={index}>
          <CardContent className="flex flex-col gap-2 pt-4">
            <span className="text-xs text-muted-foreground">{formatDate(event.date)}</span>
            {event.diagnosis ? (
              <Marks diagnosis={event.diagnosis} />
            ) : (
              <Badge variant="secondary" className="w-fit">
                Сообщение, действий не требует
              </Badge>
            )}
            <p className="break-words text-sm font-medium">{event.message}</p>
            {event.diagnosis && <Explanation diagnosis={event.diagnosis} />}
            {event.details && (
              <details>
                <summary className="cursor-pointer text-xs">Технические подробности</summary>
                <pre className="mt-2 max-h-60 overflow-auto rounded-md bg-muted p-3 text-xs">
                  {event.details}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
