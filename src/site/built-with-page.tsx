import { Mono } from './prose';
import { KeyLink } from './shell';

const TEXT = 'text-pretty text-base leading-[26px] text-soft';
const HEADING = 'mt-14 text-[22px] font-medium leading-[30px] tracking-[-0.015em] text-ink';

/** Where Faces lives. Its code is kept apart from Collider; this page only shows it and links to it. */
const FACES_URL = 'https://faces-maker.vercel.app';

export function BuiltWithPage() {
  return (
    <div className="mx-auto max-w-[960px]">
      <div className="max-w-[640px]">
        <h1 className="text-[36px] font-medium leading-[44px] tracking-[-0.025em]">Built with Collider</h1>
        <p className="mt-5 text-pretty text-[17px] leading-[28px] text-ink">
          Products made from Collider’s kit and parts. Each one shows the pieces at work outside this site.
        </p>
      </div>

      {/* The board is drawn by Faces itself, as one SVG: five of its characters on the tiles its maker gives. */}
      <figure className="mt-12 overflow-hidden rounded-[20px] shadow-[0_0_0_1px_rgb(var(--kit-ink)/0.06)]">
        <picture>
          <img
            src="/built-with/faces.svg"
            width={1600}
            height={720}
            alt="Five characters from Faces on square tiles: a red kitty in a party hat, a yellow cub with a leaf, a mint bunny in a crown, a metal star with a halo and a lilac urchin in glasses and a beret."
            loading="eager"
            decoding="async"
            className="block h-auto w-full"
          />
        </picture>
      </figure>

      <div className="max-w-[640px]">
        <h2 className={HEADING}>Faces</h2>
        <p className={`mt-3 ${TEXT}`}>
          A maker of little characters for avatars. You pick a form, a colour, a finish, the eyes and a hat, then turn
          the character in 3D or see it drawn flat. A short code keeps it, such as{' '}
          <Mono>cub.ffd45c.velvet.dots.leaf</Mono>, for a link or a database column. A user id or a name works too: the
          same one always gets the same character.
        </p>
        <p className={`mt-4 ${TEXT}`}>
          The maker runs on the kit in its dark theme. Segmented keys pick 3D or Flat and each part, switches set the
          flat look, a window offers the downloads, and copy keys take the code and the link.
        </p>
        <p className={`mt-4 ${TEXT}`}>
          It also gives code: an SVG string, a data URI, a React avatar and an address that answers with a picture, so a
          list of people can show a character for each one.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          {/* Same tab, and Faces shows a key back to this page. */}
          <KeyLink href={`${FACES_URL}/?from=collider`} sameTab look={{ variant: 'primary', size: 'large' }}>
            Open Faces
          </KeyLink>
          <KeyLink href="/design-system/" look={{ size: 'large' }}>
            See the kit
          </KeyLink>
        </div>
      </div>
    </div>
  );
}
