'use client';

import React, { useEffect, useState } from 'react';

import { formatDate, formatSize } from '../lib/format';

import { Confirm, PageTitle, QueryState } from './Shared';

import { useAdminAction, useAdminQuery } from '@/shared/hooks/useAdmin';
import { adminService, TBackupSettings } from '@/shared/services/AdminService';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Switch } from '@/shared/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

const KINDS: Record<string, string> = {
  auto: 'по расписанию',
  manual: 'вручную',
  'before-cleanup': 'перед очисткой игроков',
  'before-compact': 'перед сжатием базы',
  'before-restore': 'перед возвратом игроков',
};

export const BackupsPage = () => {
  const query = useAdminQuery(['backups'], adminService.backups);
  const [settings, setSettings] = useState<TBackupSettings>();
  const [pending, setPending] = useState<{ name: string; action: 'delete' | 'restore' }>();

  useEffect(() => {
    if (query.data) setSettings(query.data.settings);
  }, [query.data]);

  const create = useAdminAction(adminService.createBackup);
  const save = useAdminAction(adminService.saveBackupSettings);
  const remove = useAdminAction(adminService.deleteBackup);
  const restore = useAdminAction(adminService.restorePlayers);
  const download = useAdminAction(adminService.downloadBackup);

  return (
    <>
      <PageTitle title="Резервные копии" />
      <QueryState isPending={query.isPending} error={query.error} />

      {settings && (
        <Card>
          <CardHeader>
            <CardTitle>Расписание</CardTitle>
            <CardDescription>
              В копии: игроки, профили, настройки и администраторы панели. Ключи подписи и файлы
              сборок не входят. Копии лежат на том же сервере, поэтому важные скачивайте себе.
              Внутри есть хеши паролей и токены: не передавайте архив посторонним.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={settings.enabled}
                onCheckedChange={(enabled) => setSettings({ ...settings, enabled })}
              />
              Каждый день
            </label>
            <label className="flex items-center gap-2 text-sm">
              Час (UTC)
              <Input
                className="w-20"
                type="number"
                min={0}
                max={23}
                value={settings.hourUtc}
                onChange={(event) =>
                  setSettings({ ...settings, hourUtc: Number(event.target.value) })
                }
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              Хранить штук
              <Input
                className="w-20"
                type="number"
                min={1}
                max={90}
                value={settings.keep}
                onChange={(event) => setSettings({ ...settings, keep: Number(event.target.value) })}
              />
            </label>
            <Button variant="outline" onClick={() => save.mutate(settings)}>
              Сохранить
            </Button>
            <Button disabled={create.isPending} onClick={() => create.mutate(undefined)}>
              {create.isPending ? 'Создаётся…' : 'Создать копию сейчас'}
            </Button>
          </CardContent>
        </Card>
      )}

      {query.data && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Создана</TableHead>
              <TableHead>Причина</TableHead>
              <TableHead>Размер</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.items.map((backup) => (
              <TableRow key={backup.name}>
                <TableCell>{formatDate(backup.createdAt)}</TableCell>
                <TableCell>{KINDS[backup.kind] ?? backup.kind}</TableCell>
                <TableCell>{formatSize(backup.sizeBytes)}</TableCell>
                <TableCell className="space-x-2 text-right">
                  <Button size="sm" variant="outline" onClick={() => download.mutate(backup.name)}>
                    Скачать
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPending({ name: backup.name, action: 'restore' })}
                  >
                    Вернуть игроков
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPending({ name: backup.name, action: 'delete' })}
                  >
                    Удалить
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Confirm
        open={!!pending}
        danger={pending?.action === 'delete'}
        title={pending?.action === 'delete' ? 'Удалить копию?' : 'Вернуть игроков из копии?'}
        action={pending?.action === 'delete' ? 'Удалить' : 'Вернуть'}
        description={
          pending?.action === 'delete'
            ? `Файл ${pending.name} будет удалён без возможности восстановления.`
            : 'Добавятся только те игроки, которых сейчас нет в базе. Имеющиеся записи не изменятся.'
        }
        onClose={() => setPending(undefined)}
        onConfirm={() => {
          if (pending) (pending.action === 'delete' ? remove : restore).mutate(pending.name);
          setPending(undefined);
        }}
      />
    </>
  );
};
