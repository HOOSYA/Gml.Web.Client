import type { Metadata } from 'next';

import { DatabasePage } from '@/views/admin';

export const metadata: Metadata = {
  title: 'База данных',
};

const Page = () => <DatabasePage />;

export default Page;
