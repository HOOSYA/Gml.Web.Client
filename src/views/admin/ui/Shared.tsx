'use client';

import React from 'react';
import { isAxiosError } from 'axios';

import { DASHBOARD_PAGES } from '@/shared/routes';
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';

export const PageTitle = ({ title }: { title: string }) => (
  <Breadcrumbs current={title} breadcrumbs={[{ value: 'Главная', path: DASHBOARD_PAGES.HOME }]} />
);

export const QueryState = ({ isPending, error }: { isPending: boolean; error: unknown }) => {
  if (error) {
    const denied = isAxiosError(error) && error.response?.status === 403;
    return (
      <p className="text-sm text-destructive">
        {denied ? 'Раздел доступен только администраторам.' : 'Не удалось загрузить данные.'}
      </p>
    );
  }
  return isPending ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null;
};

export const Confirm = ({
  open,
  title,
  description,
  action,
  danger,
  disabled,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  action: string;
  danger?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) => (
  <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription asChild>
          <div>{description}</div>
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose}>
          Отмена
        </Button>
        <Button
          variant={danger ? 'destructive' : 'default'}
          disabled={disabled}
          onClick={onConfirm}
        >
          {action}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export const Pager = ({
  offset,
  take,
  total,
  onChange,
}: {
  offset: number;
  take: number;
  total: number;
  onChange: (offset: number) => void;
}) => (
  <div className="flex items-center gap-3 text-sm text-muted-foreground">
    <Button
      size="sm"
      variant="outline"
      disabled={offset === 0}
      onClick={() => onChange(Math.max(0, offset - take))}
    >
      Назад
    </Button>
    <span>
      {total === 0 ? 0 : offset + 1}–{Math.min(offset + take, total)} из {total}
    </span>
    <Button
      size="sm"
      variant="outline"
      disabled={offset + take >= total}
      onClick={() => onChange(offset + take)}
    >
      Дальше
    </Button>
  </div>
);
