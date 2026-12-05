'use client';

import React, { useState } from 'react';

import { formatDate, formatSize } from '../lib/format';

import { Confirm, PageTitle, Pager, QueryState } from './Shared';

import { useAdminAction, useAdminQuery } from '@/shared/hooks/useAdmin';
import { adminService, TCleanupCriteria, TCleanupPreview } from '@/shared/services/AdminService';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { Textarea } from '@/shared/ui/textarea';

const Option = ({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
}) => (
  <label className="flex cursor-pointer items-center gap-2 text-sm">
    <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />
    {children}
  </label>
);

function Cleanup() {
  const [inactive, setInactive] = useState('');
  const [withoutHwid, setWithoutHwid] = useState(false);
  const [offlineUuid, setOfflineUuid] = useState(false);
  const [includeBanned, setIncludeBanned] = useState(false);
  const [names, setNames] = useState('');
  const [preview, setPreview] = useState<{ criteria: TCleanupCriteria; data: TCleanupPreview }>();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');

  const players = names.split(/[\s,;]+/).filter(Boolean);
  const criteria: TCleanupCriteria = {
    inactiveDays: Number(inactive) > 0 ? Number(inactive) : undefined,
    withoutHwid,
    offlineUuid,
    includeBanned,
    players,
  };
  const empty = !criteria.inactiveDays && !withoutHwid && !offlineUuid && players.length === 0;

  const find = useAdminAction(
    async (value: TCleanupCriteria) => ({
      criteria: value,
      data: (await adminService.previewCleanup(value)).data,
    }),
    setPreview,
  );
  const run = useAdminAction(
    () => adminService.cleanup(preview!.criteria, preview!.data.confirmation),
    () => setPreview(undefined),
  );

  // A changed condition makes the shown list outdated.
  const change =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPreview(undefined);
    };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Кого удалить</CardTitle>
          <CardDescription>
            Условия объединяются: игрок должен подходить под все отмеченные. Из белых списков и с
            запущенным лаунчером не удаляются никогда. Перед удалением создаётся резервная копия, а
            сами записи 60 дней лежат в корзине.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <label className="flex flex-wrap items-center gap-2 text-sm">
            Не входили дней и больше
            <Input
              className="w-28"
              type="number"
              min={1}
              value={inactive}
              onChange={(event) => change(setInactive)(event.target.value)}
            />
          </label>
          <Option checked={withoutHwid} onChange={change(setWithoutHwid)}>
            Ни одного входа с HWID
          </Option>
          <Option checked={offlineUuid} onChange={change(setOfflineUuid)}>
            UUID вычислен из ника (сайт не выдавал этой учётке свой)
          </Option>
          <Option checked={includeBanned} onChange={change(setIncludeBanned)}>
            Включая заблокированных (вместе с записью пропадёт блокировка учётки)
          </Option>
          <Textarea
            placeholder="Только эти ники или UUID (через пробел, запятую или с новой строки)"
            value={names}
            onChange={(event) => change(setNames)(event.target.value)}
          />
          <div>
            <Button disabled={empty || find.isPending} onClick={() => find.mutate(criteria)}>
              Показать, кто попадает
            </Button>
          </div>
        </CardContent>
      </Card>

      {preview && (
        <Card>
          <CardHeader>
            <CardTitle>
              Подходят {preview.data.matched} из {preview.data.totalPlayers}
            </CardTitle>
            <CardDescription>
              Не тронем: заблокированных {preview.data.skippedBanned}, из белых списков{' '}
              {preview.data.skippedWhitelisted}, с запущенным лаунчером{' '}
              {preview.data.skippedOnline}.
              {preview.data.matched > preview.data.players.length &&
                ` Показаны первые ${preview.data.players.length}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="max-h-96 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ник</TableHead>
                    <TableHead>Последний вход</TableHead>
                    <TableHead>Входов</TableHead>
                    <TableHead>Признаки</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.data.players.map((player) => (
                    <TableRow key={`${player.name}-${player.uuid}`}>
                      <TableCell>{player.name}</TableCell>
                      <TableCell>{formatDate(player.lastAuth)}</TableCell>
                      <TableCell>{player.authorizations}</TableCell>
                      <TableCell className="space-x-1">
                        {player.isBanned && <Badge variant="destructive">бан</Badge>}
                        {!player.hasHwid && <Badge variant="secondary">без HWID</Badge>}
                        {player.offlineUuid && <Badge variant="outline">UUID из ника</Badge>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div>
              <Button
                variant="destructive"
                disabled={preview.data.matched === 0 || run.isPending}
                onClick={() => {
                  setTyped('');
                  setConfirming(true);
                }}
              >
                Удалить {preview.data.matched}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Confirm
        open={confirming}
        danger
        title="Удалить игроков?"
        action="Удалить"
        disabled={typed !== String(preview?.data.matched)}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          run.mutate(undefined);
        }}
        description={
          <div className="flex flex-col gap-2">
            <span>Чтобы подтвердить, введите число игроков: {preview?.data.matched}</span>
            <Input
              aria-label="Число игроков"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        }
      />
    </div>
  );
}

function Trash() {
  const [find, setFind] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const query = useAdminQuery(['trash', find, offset], () =>
    adminService.trash({ find: find || undefined, offset, take: 20 }),
  );
  const restore = useAdminAction(
    (ids: number[]) => adminService.restoreTrash(ids),
    () => setSelected([]),
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder="Ник или UUID"
          value={find}
          onChange={(event) => {
            setFind(event.target.value);
            setOffset(0);
          }}
        />
        <Button disabled={selected.length === 0} onClick={() => restore.mutate(selected)}>
          Вернуть выбранных ({selected.length})
        </Button>
      </div>
      <QueryState isPending={query.isPending} error={query.error} />
      {query.data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Ник</TableHead>
                <TableHead>UUID</TableHead>
                <TableHead>Удалён</TableHead>
                <TableHead>Кем и как</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Выбрать ${item.login}`}
                      checked={selected.includes(item.id)}
                      onCheckedChange={(value) =>
                        setSelected((current) =>
                          value ? [...current, item.id] : current.filter((id) => id !== item.id),
                        )
                      }
                    />
                  </TableCell>
                  <TableCell>{item.login}</TableCell>
                  <TableCell className="font-mono text-xs">{item.uuid}</TableCell>
                  <TableCell>{formatDate(item.deletedAt)}</TableCell>
                  <TableCell>
                    {item.actor} · {item.reason}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager offset={offset} take={20} total={query.data.total} onChange={setOffset} />
        </>
      )}
    </div>
  );
}

function Tables() {
  const [selected, setSelected] = useState<{ database: string; table: string }>();
  const [find, setFind] = useState('');
  const [offset, setOffset] = useState(0);
  const [compacting, setCompacting] = useState(false);
  const databases = useAdminQuery(['databases'], adminService.databases);
  const page = useAdminQuery(
    ['table', selected, find, offset],
    () =>
      adminService.table(selected!.database, selected!.table, {
        find: find || undefined,
        offset,
        take: 20,
      }),
    !!selected,
  );
  const compact = useAdminAction(adminService.compact);

  return (
    <div className="flex flex-col gap-4">
      <QueryState isPending={databases.isPending} error={databases.error} />
      <div className="grid gap-4 lg:grid-cols-3">
        {databases.data?.map((database) => (
          <Card key={database.id}>
            <CardHeader>
              <CardTitle className="text-base">{database.title}</CardTitle>
              <CardDescription>
                {formatSize(database.sizeBytes)}
                {database.reclaimableBytes > 1024 * 1024 &&
                  `, из них пустых ${formatSize(database.reclaimableBytes)}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {database.tables.map((table) => (
                <Button
                  key={table.name}
                  size="sm"
                  variant={
                    selected?.database === database.id && selected.table === table.name
                      ? 'default'
                      : 'outline'
                  }
                  onClick={() => {
                    setSelected({ database: database.id, table: table.name });
                    setOffset(0);
                    setFind('');
                  }}
                >
                  {table.name} · {table.rows}
                </Button>
              ))}
              {database.id === 'game' && database.reclaimableBytes > 10 * 1024 * 1024 && (
                <Button size="sm" disabled={compact.isPending} onClick={() => setCompacting(true)}>
                  Сжать базу
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {selected && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Только просмотр. Пароли, токены и ключи скрыты.
          </p>
          <Input
            className="max-w-xs"
            placeholder={`Поиск в ${selected.table}`}
            value={find}
            onChange={(event) => {
              setFind(event.target.value);
              setOffset(0);
            }}
          />
          <QueryState isPending={page.isPending} error={page.error} />
          {page.data && (
            <>
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {page.data.columns.map((column) => (
                        <TableHead key={column}>{column}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {page.data.rows.map((row, index) => (
                      <TableRow key={index}>
                        {page.data.columns.map((column) => (
                          <TableCell key={column} className="max-w-md align-top font-mono text-xs">
                            <div className="max-h-24 overflow-auto break-all">
                              {row[column] ?? '—'}
                            </div>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager offset={offset} take={20} total={page.data.total} onChange={setOffset} />
            </>
          )}
        </div>
      )}

      <Confirm
        open={compacting}
        title="Сжать базу?"
        action="Сжать"
        description="Сначала будет создана резервная копия. Пока база сжимается, вход игроков может задержаться на несколько секунд."
        onClose={() => setCompacting(false)}
        onConfirm={() => {
          setCompacting(false);
          compact.mutate(undefined);
        }}
      />
    </div>
  );
}

export const DatabasePage = () => (
  <>
    <PageTitle title="База данных" />
    <Tabs defaultValue="cleanup">
      <TabsList>
        <TabsTrigger value="cleanup">Очистка игроков</TabsTrigger>
        <TabsTrigger value="trash">Корзина</TabsTrigger>
        <TabsTrigger value="tables">Таблицы</TabsTrigger>
      </TabsList>
      <TabsContent value="cleanup">
        <Cleanup />
      </TabsContent>
      <TabsContent value="trash">
        <Trash />
      </TabsContent>
      <TabsContent value="tables">
        <Tables />
      </TabsContent>
    </Tabs>
  </>
);
