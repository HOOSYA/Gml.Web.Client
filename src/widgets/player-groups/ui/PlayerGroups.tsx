'use client';

import React, { useEffect, useState } from 'react';
import { Ban, SearchIcon } from 'lucide-react';

import { TPlayerGroupsBy } from '@/shared/api/contracts';
import { usePlayerGroups } from '@/shared/hooks/usePlayers';
import { getFormatDate } from '@/shared/lib/getFormatDate/getFormatDate';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { PlayerCardDialog } from '@/widgets/player-card/ui/PlayerCardDialog';

const HINTS: Record<TPlayerGroupsBy, string> = {
  hwid: 'Аккаунты с одного компьютера, в том числе по цепочке. Самый надёжный признак.',
  ip: 'Аккаунты с одного внешнего IP. Это могут быть и разные люди: семья, соседи, мобильный оператор.',
  localIp:
    'Одинаковый локальный IP за одним внешним: скорее всего один компьютер или одна домашняя сеть.',
};

export function PlayerGroups() {
  const [by, setBy] = useState<TPlayerGroupsBy>('hwid');
  const [minAccounts, setMinAccounts] = useState(2);
  const [search, setSearch] = useState('');
  const [find, setFind] = useState<string | undefined>(undefined);
  const [selected, setSelected] = useState<string | undefined>(undefined);

  useEffect(() => {
    const handler = setTimeout(() => setFind(search.trim() || undefined), 500);
    return () => clearTimeout(handler);
  }, [search]);

  const {
    data: groups,
    isPending,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
  } = usePlayerGroups({ by, minAccounts, find, take: 20 });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={by} onValueChange={(value) => setBy(value as TPlayerGroupsBy)}>
          <SelectTrigger className="w-[200px]" aria-label="Признак группировки">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hwid">По железу (HWID)</SelectItem>
            <SelectItem value="ip">По внешнему IP</SelectItem>
            <SelectItem value="localIp">По локальному IP</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={String(minAccounts)}
          onValueChange={(value) => setMinAccounts(Number(value))}
        >
          <SelectTrigger className="w-[220px]" aria-label="Размер группы">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2">От 2 аккаунтов</SelectItem>
            <SelectItem value="3">От 3 аккаунтов</SelectItem>
            <SelectItem value="4">Нарушители (4 и больше)</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative grow max-w-sm">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ник, IP или HWID"
            aria-label="Поиск по группам"
            className="pl-9"
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{HINTS[by]}</p>

      {isError && <span>Error: {error.message}</span>}
      {isPending && <span className="text-sm text-muted-foreground">Загрузка…</span>}
      {groups?.length === 0 && (
        <span className="text-sm text-muted-foreground">Совпадений не найдено.</span>
      )}

      {groups?.map((group) => (
        <Card key={group.key} className={group.exceedsLimit ? 'border-red-500/50' : undefined}>
          <CardHeader className="pb-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              <Badge variant={group.exceedsLimit ? 'destructive' : 'secondary'}>
                Аккаунтов: {group.accountsCount}
              </Badge>
              {by !== 'hwid' && <span className="font-mono text-sm break-all">{group.key}</span>}
              {group.lastAuth && (
                <span className="text-xs font-normal text-muted-foreground">
                  последний вход: {getFormatDate(group.lastAuth)}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap gap-2">
              {group.accounts.map((account) => (
                <Button
                  key={account.uuid}
                  variant="outline"
                  className="h-8 gap-1"
                  title={account.lastAuth ? getFormatDate(account.lastAuth) : undefined}
                  onClick={() => setSelected(account.uuid)}
                >
                  {account.isBanned && <Ban size={14} className="text-red-500" />}
                  {account.name}
                </Button>
              ))}
            </div>
            {group.addresses.length > 0 && (
              <div className="text-xs text-muted-foreground break-all">
                IP: {group.addresses.join(', ')}
              </div>
            )}
            {group.hwids.map((hwid) => (
              <div key={hwid} className="font-mono text-[11px] text-muted-foreground break-all">
                HWID: {hwid}
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      {hasNextPage && (
        <Button variant="outline" className="self-center" onClick={() => fetchNextPage()}>
          Показать ещё
        </Button>
      )}

      {selected && (
        <PlayerCardDialog uuid={selected} open onOpenChange={() => setSelected(undefined)} />
      )}
    </div>
  );
}
