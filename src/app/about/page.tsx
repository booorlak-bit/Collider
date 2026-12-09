import { AboutPage } from '@/site/about-page';
import { shareMeta } from '@/site/share';

export const metadata = shareMeta({
  title: 'About',
  description: 'Collider is designed and built by Max Burlak, AI-driven product designer for founders.',
  path: '/about/',
});

export default function Page() {
  return <AboutPage />;
}
