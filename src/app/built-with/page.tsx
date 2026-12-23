import { BuiltWithPage } from '@/site/built-with-page';
import { shareMeta } from '@/site/share';

export const metadata = shareMeta({
  title: 'Built with Collider',
  description: 'Products made from Collider’s kit and parts. The first is Faces, a maker of character avatars.',
  path: '/built-with/',
});

export default function Page() {
  return <BuiltWithPage />;
}
