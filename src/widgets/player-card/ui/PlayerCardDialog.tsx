'use client';

import React, { useState } from 'react';
import { ArrowLeft, Ban, GavelIcon, ShieldCheck, TriangleAlert } from 'lucide-react';

import {
  collectSeen,
  firstAuthDate,
  lastAuthDate,
  parseOs,
  SeenValue,
  splitLocal,
} from '../lib/history';

import { PlayerBaseEntity } from '@/shared/api/contracts';
import { $api } from '@/services/api.service';
import { usePlayer } from '@/shared/hooks/usePlayers';
import { getFormatDate, timeAgo } from '@/shared/lib/getFormatDate/getFormatDate';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';

type Props = {
  uuid: string;
  player?: PlayerBaseEntity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const date = (value?: string) => (value ? getFormatDate(value) : '-');

export function PlayerCardDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* minmax(0,1fr): без этого длинные HWID растягивают колонку шире окна */}
      <DialogContent className="max-w-3xl grid-cols-[minmax(0,1fr)] max-h-[calc(100vh-theme(spacing.16))] overflow-y-auto">
        {props.open && <PlayerCard key={props.uuid} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function PlayerCard({ uuid, player: initial }: Props) {
  // из карточки можно перейти в связанный аккаунт и вернуться
  const [trail, setTrail] = useState<string[]>([uuid]);
  const [tab, setTab] = useState('overview');
  const currentUuid = trail[trail.length - 1];
  const isInitial = !!initial && currentUuid === initial.uuid;
  const query = usePlayer(currentUuid, !isInitial);
  const player = isInitial ? initial : query.data;

  const openAccount = (next: string) => {
    setTrail((items) => [...items, next]);
    setTab('overview');
  };

  const back = trail.length > 1 && (
    <Button
      variant="ghost"
      className="h-8 w-8 p-0"
      aria-label="Назад"
      onClick={() => setTrail((items) => items.slice(0, -1))}
    >
      <ArrowLeft size={16} />
    </Button>
  );

  if (!player) {
    return (
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3">{back} Карточка игрока</DialogTitle>
        <DialogDescription>
          {query.isPending ? 'Загрузка…' : 'Не удалось загрузить игрока.'}
        </DialogDescription>
      </DialogHeader>
    );
  }

  const history = [...(player.authHistory ?? [])].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const linked = player.linkedAccounts ?? [];
  const externalIps = collectSeen(history, (h) => [h.address]);
  const localIps = collectSeen(history, (h) => splitLocal(h.localAddress));
  const hwids = collectSeen(history, (h) => [h.hwid]);
  const systems = collectSeen(history, (h) => [parseOs(h.device)]);
  const lastLocal = splitLocal(history.find((h) => h.localAddress)?.localAddress);
  const joins = [...(player.serverJoinHistory ?? [])].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3">
          {back}
          <img
            src={$api.getUri() + `/integrations/texture/head/${player.uuid}`}
            alt="skin"
            className="w-10 h-10 rounded-lg"
          />
          <span className="truncate">{player.name}</span>
        </DialogTitle>
        <DialogDescription className="break-all">UUID: {player.uuid}</DialogDescription>
      </DialogHeader>

      {player.exceedsAccountLimit && (
        <div className="flex items-center gap-2 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-500">
          <TriangleAlert size={16} className="shrink-0" />
          На этом железе аккаунтов: {player.hwidAccountsCount}. Разрешено не больше 3.
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} className="min-w-0">
        <TabsList className="w-full h-auto flex flex-wrap">
          <TabsTrigger value="overview">Обзор</TabsTrigger>
          <TabsTrigger value="linked">Связанные ({linked.length})</TabsTrigger>
          <TabsTrigger value="auth">Авторизации ({history.length})</TabsTrigger>
          <TabsTrigger value="network">Сети и железо</TabsTrigger>
          <TabsTrigger value="textures">Текстуры</TabsTrigger>
          <TabsTrigger value="server">Сервер ({joins.length})</TabsTrigger>
        </TabsList>

        <div className="mt-3 h-[46vh] overflow-y-auto pr-1">
          <TabsContent value="overview">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Статус">
                {player.isBanned ? (
                  <span className="text-red-500 flex items-center gap-1">
                    {player.isBannedPermanent ? <GavelIcon size={16} /> : <Ban size={16} />}
                    {player.isBannedPermanent ? 'Заблокирован по железу' : 'Заблокирован'}
                  </span>
                ) : (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <ShieldCheck size={16} /> Не заблокирован
                  </span>
                )}
              </Field>
              <Field label="Лаунчер">{player.isLauncherStarted ? 'Запущен' : 'Не запущен'}</Field>
              <Field label="Первый вход">{date(firstAuthDate(history))}</Field>
              <Field label="Последний вход">
                {date(lastAuthDate(history))}
                {history.length > 0 && (
                  <span className="text-muted-foreground"> · {timeAgo(history[0].date)}</span>
                )}
              </Field>
              <Field label="Последний внешний IP">{externalIps[0]?.value ?? '-'}</Field>
              <Field label="Последний локальный IP">{lastLocal.join(', ') || '-'}</Field>
              <Field label="Система">{systems[0]?.value ?? '-'}</Field>
              <Field label="Разных IP / HWID">
                {externalIps.length} / {hwids.length}
              </Field>
              <Field label="Аккаунтов на этом железе">{player.hwidAccountsCount ?? 1}</Field>
              <Field label="Сессия истекает">{date(player.expiredDate)}</Field>
              <Field label="Модель скина">{player.isSlim ? 'Тонкие руки' : 'Обычная'}</Field>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              История хранит последние 50 входов. Локальный IP присылает только новый лаунчер.
            </p>
          </TabsContent>

          <TabsContent value="linked">
            {linked.length === 0 && <Empty />}
            <div className="flex flex-col gap-2">
              {linked.map((account) => (
                <button
                  key={account.uuid}
                  type="button"
                  onClick={() => openAccount(account.uuid)}
                  className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-left hover:bg-muted"
                >
                  <span className="font-medium">{account.name}</span>
                  {account.byHwid && <Badge variant="destructive">общее железо</Badge>}
                  {account.byIp && <Badge variant="secondary">общий IP</Badge>}
                  {account.isBanned && <Badge variant="outline">заблокирован</Badge>}
                </button>
              ))}
            </div>
            {linked.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                Общее железо — надёжный признак. Общий IP бывает у семьи, соседей и клиентов одного
                мобильного оператора.
              </p>
            )}
          </TabsContent>

          <TabsContent value="auth">
            {history.length === 0 && <Empty />}
            <div className="flex flex-col gap-2">
              {history.map((h, index) => (
                <div key={index} className="rounded-md border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{date(h.date)}</span>
                    <span className="text-xs text-muted-foreground">
                      {timeAgo(h.date)} · {h.protocol}
                    </span>
                  </div>
                  <dl className="mt-2 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2 gap-y-1">
                    <Row label="Внешний IP">{h.address}</Row>
                    <Row label="Локальный IP">{h.localAddress}</Row>
                    <Row label="HWID">{h.hwid}</Row>
                    <Row label="Система">{parseOs(h.device)}</Row>
                    <Row label="Клиент">{h.device}</Row>
                  </dl>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="network">
            <div className="flex flex-col gap-4">
              <SeenList title="Внешние IP" items={externalIps} />
              <SeenList title="Локальные IP" items={localIps} />
              <SeenList title="HWID" items={hwids} />
              <SeenList title="Системы" items={systems} />
            </div>
          </TabsContent>

          <TabsContent value="textures">
            <div className="flex flex-wrap items-start gap-3">
              {player.externalTextureSkinUrl && (
                <Texture label="Скин" url={player.externalTextureSkinUrl} />
              )}
              {player.externalTextureCloakUrl && (
                <Texture label="Плащ" url={player.externalTextureCloakUrl} />
              )}
              {!player.externalTextureSkinUrl && !player.externalTextureCloakUrl && <Empty />}
            </div>
          </TabsContent>

          <TabsContent value="server">
            {joins.length === 0 && <Empty />}
            <div className="flex flex-col gap-2">
              {joins.map((join, index) => (
                <div key={index} className="rounded-md border p-3 text-sm">
                  <div className="font-medium">{date(join.date)}</div>
                  <div className="text-muted-foreground break-all">Сервер: {join.serverUuid}</div>
                </div>
              ))}
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm break-all">{children}</dd>
    </div>
  );
}

function Row({ label, children }: { label: string; children?: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono text-xs break-all self-center">{children || '-'}</dd>
    </>
  );
}

function SeenList({ title, items }: { title: string; items: SeenValue[] }) {
  return (
    <div>
      <div className="text-sm text-muted-foreground">
        {title} ({items.length})
      </div>
      {items.length === 0 && <Empty />}
      {items.map((item) => (
        <div key={item.value} className="mt-1 rounded-md border p-2">
          <div className="font-mono text-xs break-all">{item.value}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            входов: {item.count} · последний: {date(item.last)}
          </div>
        </div>
      ))}
    </div>
  );
}

function Texture({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-center text-xs">
      <img
        src={url}
        alt={label}
        className="h-32 w-32 rounded border object-contain [image-rendering:pixelated]"
      />
      <span className="text-muted-foreground">{label}</span>
    </a>
  );
}

function Empty() {
  return <div className="text-sm text-muted-foreground">Нет данных.</div>;
}
