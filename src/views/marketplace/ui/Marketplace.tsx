'use client';

import React, { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Trash, Upload } from 'lucide-react';
import { toast } from 'sonner';

import { deletePlugin, fetchInstalledPlugins, uploadPlugin } from '../api/plugins';

import { Breadcrumbs } from '@/shared/ui/Breadcrumbs';
import { DASHBOARD_PAGES } from '@/shared/routes';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { isAxiosError } from '@/shared/lib/isAxiosError/isAxiosError';

const pluginsKey = ['plugins'];

export const MarketplacePage = () => {
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const plugins = useQuery({ queryKey: pluginsKey, queryFn: fetchInstalledPlugins });

  const done = async (description: string) => {
    await queryClient.invalidateQueries({ queryKey: pluginsKey });
    toast.success('Успешно', { description });
  };

  const upload = useMutation({
    mutationFn: uploadPlugin,
    onSuccess: () => done('Модуль установлен'),
    onError: (error) => isAxiosError({ toast, error }),
  });

  const remove = useMutation({
    mutationFn: deletePlugin,
    onSuccess: () => done('Модуль удалён'),
    onError: (error) => isAxiosError({ toast, error }),
  });

  return (
    <>
      <Breadcrumbs current={'Модули'} breadcrumbs={[{ value: 'Главная', path: DASHBOARD_PAGES.HOME }]} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          ZIP-архив: <code>product.json</code> (Id, Name, Description) в корне, сборки в{' '}
          <code>backend/</code>, скрипты в <code>frontend/</code>. Код модуля выполняется на сервере,
          ставьте только свои или проверенные.
        </p>
        <input
          ref={input}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file);
            e.target.value = '';
          }}
        />
        <Button className="gap-2" disabled={upload.isPending} onClick={() => input.current?.click()}>
          <Upload size={16} />
          {upload.isPending ? 'Установка…' : 'Установить из ZIP'}
        </Button>
      </div>

      {plugins.isError && <span>Не удалось получить список модулей.</span>}
      {plugins.data?.length === 0 && (
        <span className="text-sm text-muted-foreground">Модули не установлены.</span>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plugins.data?.map((plugin) => (
          <Card key={plugin.id}>
            <CardHeader>
              <CardTitle className="text-base break-words">{plugin.name}</CardTitle>
              <CardDescription className="break-words">{plugin.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-2">
              {plugin.projectLink ? (
                <a
                  href={plugin.projectLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-sm text-muted-foreground"
                >
                  <ExternalLink size={14} /> Страница
                </a>
              ) : (
                <span />
              )}
              <Button
                variant="destructive"
                className="gap-2"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`Удалить модуль «${plugin.name}»?`)) remove.mutate(plugin.id);
                }}
              >
                <Trash size={14} /> Удалить
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
};
