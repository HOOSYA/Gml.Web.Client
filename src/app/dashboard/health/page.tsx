import type { Metadata } from 'next';

import { HealthPage } from '@/views/admin';

export const metadata: Metadata = {
  title: 'Состояние',
};

const Page = () => <HealthPage />;

export default Page;
