import { shareMeta } from '@/site/share';
import { VoltPieces } from '@/volt/pieces';

export const metadata = shareMeta({
  title: 'Pieces of Volt',
  description: 'The keys, dots and colours of Volt, and Collider’s own parts wearing it.',
  path: '/volt/pieces/',
});

export default function Page() {
  return <VoltPieces />;
}
