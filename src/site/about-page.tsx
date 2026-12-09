import { AboutBackdrop } from './about-backdrop';
import { TEXT_LINK } from './prose';
import { GitHubMark, KeyLink } from './shell';
import { AUTHOR } from './site';

export function AboutPage() {
  return (
    // Pulled out to the page’s edges and up under the top bar, like the home page, so the faders run off three sides.
    <div className="site-art relative isolate -mx-5 -mt-16 overflow-hidden px-5 pt-16 sm:-mx-7 sm:px-7">
      <AboutBackdrop />
      <section className="mx-auto max-w-[640px] pb-20 pt-10 sm:pb-28 sm:pt-16">
        <h1 className="text-[34px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[40px]">{AUTHOR.name}</h1>
        <p className="mt-3 text-[17px] leading-[26px] text-soft">AI-driven product designer for founders</p>

        <div className="mt-10 space-y-5 text-pretty text-[17px] leading-[28px] text-soft">
          <p className="text-ink">Collider is a design system for AI agent products.</p>
          <p>
            Small, finished parts for the moments an agent asks, acts, fails and answers: chat, working states, answers,
            checks, workflows and control. Each one comes with its states, its code and a prompt.
          </p>
          <p>
            More about my work is on{' '}
            <a href={AUTHOR.url} target="_blank" rel="noreferrer" className={TEXT_LINK}>
              my site
            </a>
            .
          </p>
        </div>

        <div className="mt-9 flex flex-wrap items-center gap-3">
          <KeyLink href={AUTHOR.url} look={{ variant: 'primary', size: 'large' }}>
            Visit maxburlak.com
            <span className="sr-only"> (opens in a new tab)</span>
          </KeyLink>
          <KeyLink href={`${AUTHOR.url}/about`} look={{ size: 'large' }}>
            More about me
            <span className="sr-only"> (opens in a new tab)</span>
          </KeyLink>
          <KeyLink href={AUTHOR.github} look={{ size: 'large' }}>
            <GitHubMark />
            GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </KeyLink>
        </div>
      </section>
    </div>
  );
}
