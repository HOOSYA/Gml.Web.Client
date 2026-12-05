import type { Metadata } from 'next';

import { AuditPage } from '@/views/admin';

export const metadata: Metadata = {
  title: 'Журнал действий',
};

const Page = () => <AuditPage />;

export default Page;
