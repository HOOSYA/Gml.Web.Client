'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { formatDate } from '../lib/format';

import { Explanation, Marks, Report } from './ErrorsPanel';
import { QueryState } from './Shared';

import { useAdminAction, useAdminQuery } from '@/shared/hooks/useAdmin';
import { adminService, TReportLimits } from '@/shared/services/AdminService';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

const REFRESH_MS = 5000;

/** Reports of one watched player, refreshed while the page is open. */
function Reports({ value }: { value: string }) {
  const query = useQuery({
    queryKey: ['admin', 'watch-reports', value],
    queryFn: () => adminService.watchReports(value),
    refetchInterval: REFRESH_MS,
    retry: false,
  });

  return (
    <div className="flex flex-col gap-2">
      <QueryState isPending={query.isPending} error={query.error} />
      {query.data?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Отчётов пока нет. Попросите игрока повторить действие: список обновляется сам.
        </p>
      )}
      {query.data?.map((report) => (
        <Card key={report.event.id}>
          <CardContent className="flex flex-col gap-2 pt-4">
            <span className="text-xs text-muted-foreground">{formatDate(report.event.date)}</span>
            <Marks diagnosis={report.diagnosis} />
            <h3 className="font-semibold">{report.diagnosis.title}</h3>
            <Explanation diagnosis={report.diagnosis} />
            <details>
              <summary className="cursor-pointer text-sm font-medium">Текст и стек целиком</summary>
              <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">
                {`${report.type}: ${report.message}\n\n${report.stackTrace}`}
              </pre>
            </details>
            {report.event.details['log.tail'] && (
              <details>
                <summary className="cursor-pointer text-sm font-medium">
                  Лог игры перед ошибкой
                </summary>
                <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">
                  {report.event.details['log.tail']}
                </pre>
              </details>
            )}
            <Report report={report.event} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Limits() {
  const query = useAdminQuery(['report-limits'], adminService.reportLimits);
  const [limits, setLimits] = useState<TReportLimits>();
  const save = useAdminAction(adminService.saveReportLimits);

  useEffect(() => {
    if (query.data) setLimits(query.data);
  }, [query.data]);

  if (!limits) return <QueryState isPending={query.isPending} error={query.error} />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Хранение отчётов</CardTitle>
        <CardDescription>
          Чтобы база не разрасталась: одна и та же ошибка с одного компьютера сохраняется раз в
          сутки (повторы считаются), длинные тексты обрезаются с сохранением начала и конца. Отчёты
          по наблюдению хранятся целиком 30 дней, не больше 500.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          Не больше отчётов
          <Input
            className="w-28"
            type="number"
            value={limits.maxReports}
            onChange={(event) => setLimits({ ...limits, maxReports: Number(event.target.value) })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          Хранить дней
          <Input
            className="w-20"
            type="number"
            value={limits.days}
            onChange={(event) => setLimits({ ...limits, days: Number(event.target.value) })}
          />
        </label>
        <Button variant="outline" onClick={() => save.mutate(limits)}>
          Сохранить
        </Button>
      </CardContent>
    </Card>
  );
}

export function WatchPanel() {
  const list = useAdminQuery(['watch'], adminService.watchList);
  const [value, setValue] = useState('');
  const [hours, setHours] = useState('24');
  const [opened, setOpened] = useState<string>();
  const add = useAdminAction(
    () => adminService.watch(value.trim(), Number(hours)),
    () => {
      setOpened(value.trim());
      setValue('');
    },
  );
  const stop = useAdminAction(adminService.unwatch);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Поймать ошибку у игрока</CardTitle>
          <CardDescription>
            Пока идёт наблюдение, от этого игрока сохраняется всё: без отсева повторов и без
            обрезки. У старого лаунчера ника в отчёте нет, поэтому игрок узнаётся по IP его входов;
            надёжнее всего указать имя компьютера.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (value.trim()) add.mutate(undefined);
            }}
          >
            <Input
              className="max-w-xs"
              placeholder="Ник, имя компьютера или IP"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
            <Select value={hours} onValueChange={setHours}>
              <SelectTrigger className="w-36" aria-label="Срок наблюдения">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">на 1 час</SelectItem>
                <SelectItem value="24">на сутки</SelectItem>
                <SelectItem value="168">на неделю</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" disabled={!value.trim() || add.isPending}>
              Наблюдать
            </Button>
          </form>

          <QueryState isPending={list.isPending} error={list.error} />
          {list.data?.map((entry) => (
            <div key={entry.value} className="flex flex-wrap items-center gap-3 text-sm">
              <b className="break-all">{entry.value}</b>
              <span className="text-muted-foreground">до {formatDate(entry.until)}</span>
              <Button size="sm" variant="outline" onClick={() => setOpened(entry.value)}>
                Отчёты
              </Button>
              <Button size="sm" variant="ghost" onClick={() => stop.mutate(entry.value)}>
                Прекратить
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {opened && <Reports value={opened} />}
      <Limits />
    </div>
  );
}
