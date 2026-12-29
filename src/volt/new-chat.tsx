'use client';

import { ChevronRight, X } from 'lucide-react';
import { useState, type Dispatch } from 'react';

import { Button } from '@/parts/kit/ui';
import { Composer } from './composer';
import { ToolTile } from './connectors';
import { DotPicture, type Scene } from './dots';
import type { Action, State } from './store';

const SKILLS: readonly { name: string; line: string; scene: Scene; ask: string }[] = [
  {
    name: 'Short ad from an idea',
    line: 'Four shots and an end card, cut to fifteen seconds, in your colours.',
    scene: 'cup',
    ask: 'Make a 15-second ad for our autumn blend',
  },
  {
    name: 'Playlist covers',
    line: 'One look across a whole set of playlists.',
    scene: 'sea',
    ask: 'Draw four covers for the shop playlists, one look for all of them',
  },
  {
    name: 'Menu photos',
    line: 'Clean product shots from a list of names.',
    scene: 'beans',
    ask: 'Take photos for the new menu: flat white, house beans, back page',
  },
];

export function NewChat({
  state,
  send,
  onConnect,
}: {
  state: State;
  send: Dispatch<Action>;
  onConnect: (id: string) => void;
}) {
  const [words, setWords] = useState('');
  const [strip, setStrip] = useState(true);
  const [first, ...rest] = SKILLS;
  const linked = state.connected.includes('ads');
  return (
    <div className="vt-new">
      <h1>What shall we make?</h1>
      <Composer
        autoFocus
        words={words}
        onWords={setWords}
        onSend={(ask) => send({ type: 'send', ...ask })}
        strip={
          strip && !linked ? (
            <div className="vt-strip">
              <span className="vt-strip-tiles" aria-hidden>
                <ToolTile id="ads" />
                <ToolTile id="clips" />
                <ToolTile id="messages" />
              </span>
              <span className="vt-strip-words">Send what you make straight to your channels</span>
              <Button size="small" onClick={() => onConnect('ads')}>
                Connect
              </Button>
              <button type="button" className="vt-x" aria-label="Hide this line" onClick={() => setStrip(false)}>
                <X aria-hidden />
              </button>
            </div>
          ) : undefined
        }
      />

      <section className="vt-skills" aria-label="Ways to start">
        <button type="button" className="vt-skill-first" onClick={() => setWords(first!.ask)}>
          <DotPicture scene={first!.scene} across={44} live />
          <span>
            <b>{first!.name}</b>
            <span>{first!.line}</span>
          </span>
          <ChevronRight aria-hidden />
        </button>
        {rest.map((skill) => (
          <button key={skill.name} type="button" className="vt-skill" onClick={() => setWords(skill.ask)}>
            <DotPicture scene={skill.scene} across={16} />
            <b>{skill.name}</b>
            <span>{skill.line}</span>
            <ChevronRight aria-hidden />
          </button>
        ))}
      </section>
    </div>
  );
}
