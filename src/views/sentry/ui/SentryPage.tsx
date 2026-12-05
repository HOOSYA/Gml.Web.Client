'use client';

import { useSentryStats, useSentrySummary } from '@/shared/hooks';
import { ErrorsPanel, ServerEvents, WatchPanel } from '@/views/admin';
import { DASHBOARD_PAGES } from '@/shared/routes';
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { SentryStats } from '@/widgets/sentry-stats';
import { SentryAnalytics } from '@/widgets/sentry-analytics';

export const SentryPage = () => {
  const { data: chartData, isLoading } = useSentryStats();

  const { data: summaryData, isLoading: summaryIsLoading } = useSentrySummary();

  return (
    <>
      <Breadcrumbs
        current={'Ошибки'}
        breadcrumbs={[{ value: 'Главная', path: DASHBOARD_PAGES.HOME }]}
      />

      <Tabs defaultValue="diagnosis">
        <TabsList className="w-fit">
          <TabsTrigger value="diagnosis">Разбор</TabsTrigger>
          <TabsTrigger value="watch">Наблюдение</TabsTrigger>
          <TabsTrigger value="server">События сервера</TabsTrigger>
          <TabsTrigger value="stats">Статистика</TabsTrigger>
          <TabsTrigger value="details">Аналитика</TabsTrigger>
        </TabsList>
        <TabsContent value="diagnosis">
          <ErrorsPanel />
        </TabsContent>
        <TabsContent value="watch">
          <WatchPanel />
        </TabsContent>
        <TabsContent value="server">
          <ServerEvents />
        </TabsContent>
        <TabsContent value="stats">
          <SentryStats chartData={chartData!} summaryData={summaryData!} />
        </TabsContent>
        <TabsContent value="details">
          <SentryAnalytics />
        </TabsContent>
      </Tabs>

      {/*<div className="flex gap-6 items-start">*/}
      {/*  {data &&*/}
      {/*    data.bugs.map(({ graphics, exception }) => (*/}
      {/*      <div key={exception}>*/}
      {/*        <SentryChart graphics={graphics} />*/}
      {/*      </div>*/}
      {/*    ))}*/}
      {/*</div>*/}
    </>
  );
};
