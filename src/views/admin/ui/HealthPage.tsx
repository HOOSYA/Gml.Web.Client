'use client';

import React, { useEffect, useState } from 'react';

import { PageTitle, QueryState } from './Shared';

import { useAdminAction, useAdminQuery } from '@/shared/hooks/useAdmin';
import { adminService, TAlertSettings } from '@/shared/services/AdminService';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';

const COLORS = { Ok: 'bg-green-500', Warning: 'bg-yellow-500', Critical: 'bg-red-500' };
const LABELS = { Ok: 'в норме', Warning: 'внимание', Critical: 'проблема' };

function Alerts() {
  const query = useAdminQuery(['alerts'], adminService.alerts);
  const [settings, setSettings] = useState<TAlertSettings>();

  useEffect(() => {
    if (query.data) setSettings(query.data);
  }, [query.data]);

  const save = useAdminAction(adminService.saveAlerts);
  const test = useAdminAction(adminService.testAlerts);

  if (!settings) return <QueryState isPending={query.isPending} error={query.error} />;

  const set = (value: Partial<TAlertSettings>) => setSettings({ ...settings, ...value });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Оповещения</CardTitle>
        <CardDescription>
          Сообщение приходит, когда что-то стало плохо или снова в норме: диск, память, копии,
          всплеск ошибок, новые группы мультиаккаунтов. Данные игроков не отправляются. Если весь
          сервер выключен, сообщить он не сможет.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex max-w-xl flex-col gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={settings.enabled} onCheckedChange={(enabled) => set({ enabled })} />
          Включить
        </label>
        <Select
          value={settings.kind}
          onValueChange={(kind) => set({ kind: kind as TAlertSettings['kind'] })}
        >
          <SelectTrigger aria-label="Куда отправлять">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="discord">Discord</SelectItem>
            <SelectItem value="telegram">Telegram</SelectItem>
          </SelectContent>
        </Select>
        {settings.kind === 'discord' ? (
          <Input
            placeholder="Ссылка вебхука канала Discord"
            value={settings.discordWebhook ?? ''}
            onChange={(event) => set({ discordWebhook: event.target.value })}
          />
        ) : (
          <>
            <Input
              placeholder="Токен бота из @BotFather"
              value={settings.telegramToken ?? ''}
              onChange={(event) => set({ telegramToken: event.target.value })}
            />
            <Input
              placeholder="Номер чата или @канал"
              value={settings.telegramChat ?? ''}
              onChange={(event) => set({ telegramChat: event.target.value })}
            />
          </>
        )}
        <label className="flex items-center gap-2 text-sm">
          Тревога, если свободно на диске меньше, %
          <Input
            className="w-20"
            type="number"
            value={settings.minFreeDiskPercent}
            onChange={(event) => set({ minFreeDiskPercent: Number(event.target.value) })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          Тревога, если ошибок за час не меньше
          <Input
            className="w-20"
            type="number"
            value={settings.errorsPerHour}
            onChange={(event) => set({ errorsPerHour: Number(event.target.value) })}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => save.mutate(settings)}>Сохранить</Button>
          <Button
            variant="outline"
            disabled={test.isPending}
            onClick={() => test.mutate(undefined)}
          >
            Отправить проверочное
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export const HealthPage = () => {
  const query = useAdminQuery(['health'], adminService.health);

  return (
    <>
      <PageTitle title="Состояние" />
      <QueryState isPending={query.isPending} error={query.error} />
      {query.data && (
        <>
          <p className="text-sm text-muted-foreground">
            API работает {query.data.uptimeHours} ч.{' '}
            <Button variant="link" className="h-auto p-0" onClick={() => query.refetch()}>
              Проверить снова
            </Button>
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {query.data.checks.map((check) => (
              <Card key={check.key}>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${COLORS[check.status]}`} />
                    {check.title} · {LABELS[check.status]}
                  </CardDescription>
                  <CardTitle className="text-lg">{check.value}</CardTitle>
                </CardHeader>
                {check.advice && (
                  <CardContent className="text-sm text-muted-foreground">
                    {check.advice}
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </>
      )}
      <Alerts />
    </>
  );
};
