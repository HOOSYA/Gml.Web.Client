'use client';

import { MarketplaceContent } from '../components';

import { Breadcrumbs } from '@/shared/ui/Breadcrumbs';
import { DASHBOARD_PAGES } from '@/shared/routes';

export const MarketplacePage = () => {
  return (
    <>
      <Breadcrumbs
        current={'Модули'}
        breadcrumbs={[{ value: 'Главная', path: DASHBOARD_PAGES.HOME }]}
      />

      <MarketplaceContent />
    </>
  );
};
