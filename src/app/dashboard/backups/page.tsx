import type { Metadata } from 'next';

import { BackupsPage } from '@/views/admin';

export const metadata: Metadata = {
  title: 'Резервные копии',
};

const Page = () => <BackupsPage />;

export default Page;
