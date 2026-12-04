'use client';

import React, { useEffect, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table';
import { useInView } from 'react-intersection-observer';
import {
  Cpu,
  Filter,
  Fingerprint,
  Hash,
  Network,
  SearchIcon,
  User as UserIcon,
  X,
} from 'lucide-react';

import { useColumns } from '../lib/columns';

import { PlayersTableSkeleton } from './PlayersTableSkeleton';

import { PlayersFilters, usePlayers } from '@/shared/hooks/usePlayers';
import { TPlayersSortBy } from '@/shared/api/contracts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';

const EMPTY_FILTERS = {
  findName: '',
  findUuid: '',
  findIp: '',
  findLocalIp: '',
  findHwid: '',
  onlyMultiAccounts: false,
  onlyLauncherStarted: false,
  onlyBlocked: false,
  onlyDeviceBlocked: false,
  withoutHwid: false,
  authFrom: '',
  authTo: '',
  sortBy: '',
  sortDesc: false,
  take: 20,
};

type FiltersState = typeof EMPTY_FILTERS;

const TEXT_FILTERS = [
  { key: 'findName', label: 'Ник', icon: UserIcon },
  { key: 'findUuid', label: 'UUID', icon: Hash },
  { key: 'findIp', label: 'Внешний IP', icon: Fingerprint },
  { key: 'findLocalIp', label: 'Локальный IP', icon: Network },
  { key: 'findHwid', label: 'HWID', icon: Cpu },
] as const;

const FLAG_FILTERS = [
  { key: 'onlyMultiAccounts', label: 'Больше 3 учёток' },
  { key: 'onlyLauncherStarted', label: 'Лаунчер запущен' },
  { key: 'onlyBlocked', label: 'Заблокированные' },
  { key: 'onlyDeviceBlocked', label: 'Заблокированные по железу' },
  { key: 'withoutHwid', label: 'Без HWID' },
] as const;

const toRequest = (filters: FiltersState): PlayersFilters => ({
  findName: filters.findName.trim() || undefined,
  findUuid: filters.findUuid.trim() || undefined,
  findIp: filters.findIp.trim() || undefined,
  findLocalIp: filters.findLocalIp.trim() || undefined,
  findHwid: filters.findHwid.trim() || undefined,
  onlyMultiAccounts: filters.onlyMultiAccounts || undefined,
  onlyLauncherStarted: filters.onlyLauncherStarted || undefined,
  onlyBlocked: filters.onlyBlocked || undefined,
  onlyDeviceBlocked: filters.onlyDeviceBlocked || undefined,
  withoutHwid: filters.withoutHwid || undefined,
  authFrom: filters.authFrom ? new Date(`${filters.authFrom}T00:00:00`).toISOString() : undefined,
  authTo: filters.authTo ? new Date(`${filters.authTo}T23:59:59`).toISOString() : undefined,
  sortBy: filters.sortBy ? (Number(filters.sortBy) as TPlayersSortBy) : undefined,
  sortDesc: filters.sortDesc,
  take: filters.take,
});

export function PlayersTable() {
  const { ref, inView } = useInView();
  const [filters, setFilters] = useState<FiltersState>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<PlayersFilters>(() => toRequest(EMPTY_FILTERS));

  const set = <K extends keyof FiltersState>(key: K, value: FiltersState[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const { data: players, isPending, isError, error, fetchNextPage, refetch } = usePlayers(applied);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const { columns } = useColumns();

  const table = useReactTable({
    data: players || [],
    columns: columns,
    getCoreRowModel: getCoreRowModel(),
    state: {
      sorting,
      pagination: {
        pageSize: players?.length || 20,
        pageIndex: 0,
      },
      columnVisibility,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  useEffect(() => {
    if (inView) {
      fetchNextPage();
    }
  }, [fetchNextPage, inView]);

  // Auto-search when user stops typing (debounce)
  useEffect(() => {
    const handler = setTimeout(() => setApplied(toRequest(filters)), 500);
    return () => clearTimeout(handler);
  }, [filters]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setApplied(toRequest(filters));
    refetch();
  };

  const chips: { key: keyof FiltersState; text: string }[] = [
    ...TEXT_FILTERS.filter(({ key }) => filters[key]).map(({ key, label }) => ({
      key,
      text: `${label}: ${filters[key]}`,
    })),
    ...FLAG_FILTERS.filter(({ key }) => filters[key]).map(({ key, label }) => ({
      key,
      text: label,
    })),
  ];
  if (filters.authFrom) chips.push({ key: 'authFrom', text: `Входил с ${filters.authFrom}` });
  if (filters.authTo) chips.push({ key: 'authTo', text: `Входил по ${filters.authTo}` });

  return (
    <>
      {/* Keep filters always mounted to preserve focus */}
      {isError && <span>Error: {error.message}</span>}
      <div className="flex flex-col gap-4" style={{ opacity: isPending ? 0.6 : 1 }}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter size={16} /> Фильтры игроков
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {TEXT_FILTERS.map(({ key, label, icon: Icon }) => (
                  <div key={key} className="relative">
                    <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder={label}
                      aria-label={`Поиск: ${label}`}
                      value={filters[key]}
                      onChange={(e) => set(key, e.target.value)}
                      className="pl-9"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {FLAG_FILTERS.map(({ key, label }) => (
                  <label key={key} className="inline-flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={filters[key]}
                      onCheckedChange={(v) => set(key, v === true)}
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Входил с</span>
                  <Input
                    type="date"
                    aria-label="Входил с даты"
                    className="w-[160px]"
                    value={filters.authFrom}
                    onChange={(e) => set('authFrom', e.target.value)}
                  />
                  <span className="text-sm text-muted-foreground">по</span>
                  <Input
                    type="date"
                    aria-label="Входил по дату"
                    className="w-[160px]"
                    value={filters.authTo}
                    onChange={(e) => set('authTo', e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Сортировать по</span>
                  <Select value={filters.sortBy} onValueChange={(value) => set('sortBy', value)}>
                    <SelectTrigger className="w-[220px]">
                      <SelectValue placeholder="Не выбрано" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Имя</SelectItem>
                      <SelectItem value="3">Последний вход</SelectItem>
                      <SelectItem value="4">Учётки на железе</SelectItem>
                      <SelectItem value="1">Количество авторизаций</SelectItem>
                      <SelectItem value="2">Окончание сессии</SelectItem>
                    </SelectContent>
                  </Select>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={filters.sortDesc}
                      onCheckedChange={(v) => set('sortDesc', v === true)}
                    />
                    По убыванию
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">На страницу</span>
                  <Select
                    value={String(filters.take)}
                    onValueChange={(v) => set('take', Number(v))}
                  >
                    <SelectTrigger className="w-[100px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-muted-foreground"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                  >
                    <X size={16} /> Сбросить
                  </Button>
                  <Button type="submit" variant="outline" className="gap-2" disabled={isPending}>
                    <SearchIcon size={16} />
                    {isPending ? 'Поиск…' : 'Найти'}
                  </Button>
                </div>
              </div>

              {chips.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {chips.map((chip) => (
                    <span
                      key={chip.key}
                      className="px-2 py-1 text-xs rounded bg-muted text-muted-foreground flex items-center gap-1"
                    >
                      {chip.text}
                      <button
                        type="button"
                        className="ml-1 opacity-70 hover:opacity-100"
                        onClick={() => set(chip.key, EMPTY_FILTERS[chip.key])}
                        aria-label={`Убрать фильтр: ${chip.text}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </form>
          </CardContent>
        </Card>
        {players && (
          <div className="rounded-md border w-full">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} style={{ width: header.getSize() }}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center">
                      Нет данных.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
        <div ref={ref} style={{ height: '10px' }} />
      </div>
    </>
  );
}
