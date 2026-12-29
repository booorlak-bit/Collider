import { shareMeta } from '@/site/share';
import { VoltApp } from '@/volt/app';

export const metadata = shareMeta({
  title: 'Volt',
  description: 'Collider in a charged skin: thick keys, one lime, and dots for everything alive. A whole app to press.',
  path: '/volt/',
});

export default function Page() {
  return <VoltApp />;
}
