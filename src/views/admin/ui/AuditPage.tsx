'use client';

import React, { useState } from 'react';

import { formatDate } from '../lib/format';

import { PageTitle, Pager, QueryState } from './Shared';

import { useAdminQuery } from '@/shared/hooks/useAdmin';
import { adminService } from '@/shared/services/AdminService';
import { Badge } from '@/shared/ui/badge';
import { Input } from '@/shared/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

export const AuditPage = () => {
  const [find, setFind] = useState('');
  const [offset, setOffset] = useState(0);
  const query = useAdminQuery(['audit', find, offset], () =>
    adminService.audit({ find: find || undefined, offset, take: 50 }),
  );

  return (
    <>
      <PageTitle title="Журнал действий" />
      <p className="text-sm text-muted-foreground">
        Всё, что меняли администраторы и приложения с токеном, и входы в панель. Хранится 180 дней.
      </p>
      <Input
        className="max-w-xs"
        placeholder="Кто, что, UUID…"
        value={find}
        onChange={(event) => {
          setFind(event.target.value);
          setOffset(0);
        }}
      />
      <QueryState isPending={query.isPending} error={query.error} />
      {query.data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Когда</TableHead>
                <TableHead>Кто</TableHead>
                <TableHead>Действие</TableHead>
                <TableHead>Итог</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Подробности</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap">{formatDate(item.date)}</TableCell>
                  <TableCell>{item.actor}</TableCell>
                  <TableCell title={`${item.method} ${item.path}`}>{item.action}</TableCell>
                  <TableCell>
                    <Badge variant={item.status < 400 ? 'secondary' : 'destructive'}>
                      {item.status < 400 ? 'выполнено' : `отказ ${item.status}`}
                    </Badge>
                  </TableCell>
                  <TableCell>{item.ip}</TableCell>
                  <TableCell className="max-w-sm break-all font-mono text-xs">
                    {item.details}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager offset={offset} take={50} total={query.data.total} onChange={setOffset} />
        </>
      )}
    </>
  );
};
