'use client';

import { DASHBOARD_PAGES } from '@/shared/routes';
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { PlayerGroups } from '@/widgets/player-groups/ui/PlayerGroups';
import { PlayersTable } from '@/widgets/players-table/ui/PlayersTable';

export const PlayersPage = () => {
  return (
    <>
      <Breadcrumbs
        current={'Игроки'}
        breadcrumbs={[{ value: 'Главная', path: DASHBOARD_PAGES.HOME }]}
      />

      <Tabs defaultValue="players">
        <TabsList>
          <TabsTrigger value="players">Игроки</TabsTrigger>
          <TabsTrigger value="groups">Мультиаккаунты</TabsTrigger>
        </TabsList>
        <TabsContent value="players">
          <PlayersTable />
        </TabsContent>
        <TabsContent value="groups">
          <PlayerGroups />
        </TabsContent>
      </Tabs>
    </>
  );
};
