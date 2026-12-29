'use client';

import { ArrowUp, Mic, Plus, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { HandIcon, BoltIcon, FolderIcon } from '@/parts/kit/icons';
import { IconButton, Menu } from '@/parts/kit/ui';
import { DotPicture, DotWave, type Scene } from './dots';
import { COST, type Look } from './store';

const FILES = [
  { id: 'kit', name: 'Morrow brand kit', scene: 'card' as Scene },
  { id: 'shoot', name: 'Counter shoot, 12 photos', scene: 'cup' as Scene },
];
const HEARD = 'Make a 15-second ad for our autumn blend, warm light, no people';

export interface Ask {
  ask: string;
  look: Look;
  ahead: boolean;
}

/** Where a request starts: the words, what goes with them, how finished it should be, and whether it may go ahead. */
export function Composer({
  words,
  onWords,
  onSend,
  strip,
  autoFocus,
}: {
  words: string;
  onWords: (words: string) => void;
  onSend: (ask: Ask) => void;
  /** A line that stands behind the box, along its top. */
  strip?: React.ReactNode;
  autoFocus?: boolean;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [look, setLook] = useState<Look>('draft');
  const [ahead, setAhead] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [listening, setListening] = useState(false);
  const ready = words.trim().length > 0 && !listening;

  // As tall as its words, up to eight lines.
  useLayoutEffect(() => {
    const node = field.current;
    if (!node) return;
    node.style.height = '0';
    node.style.height = `${Math.min(node.scrollHeight, 192)}px`;
  }, [words, listening]);

  useEffect(() => {
    if (!listening) return;
    const timer = setTimeout(() => {
      setListening(false);
      onWords(HEARD);
      field.current?.focus();
    }, 2600);
    return () => clearTimeout(timer);
  }, [listening, onWords]);

  const submit = () => {
    if (!ready) return;
    onSend({ ask: words.trim(), look, ahead });
  };

  return (
    <div className="vt-composer">
      {strip}
      <form
        className="vt-composer-box"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {files.length > 0 && (
          <ul className="vt-files" aria-label="Goes with your words">
            {files.map((id) => {
              const file = FILES.find((item) => item.id === id)!;
              return (
                <li key={id}>
                  <DotPicture scene={file.scene} across={14} />
                  {file.name}
                  <button
                    type="button"
                    aria-label={`Take out ${file.name}`}
                    onClick={() => setFiles(files.filter((other) => other !== id))}
                  >
                    <X aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {listening ? (
          <div className="vt-listening" role="status">
            <DotWave levels={[]} live rows={7} />
            <span>Listening. Say what you want made.</span>
          </div>
        ) : (
          <textarea
            ref={field}
            rows={1}
            autoFocus={autoFocus}
            aria-label="What to make"
            placeholder="A 15-second ad for our autumn blend"
            value={words}
            onChange={(event) => onWords(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              submit();
            }}
          />
        )}
        <div className="vt-composer-row">
          <Menu
            label="Add"
            icon={<Plus aria-hidden />}
            side="top"
            items={FILES.map((file) => ({
              id: file.id,
              label: file.name,
              icon: <FolderIcon />,
              disabled: files.includes(file.id),
              onSelect: () => setFiles([...files, file.id]),
            }))}
          />
          <PlainMenu
            label={look === 'draft' ? 'Draft' : 'Final'}
            tag={`${COST[look]} credits`}
            name="How finished"
            items={[
              { id: 'draft', label: 'Draft', hint: `${COST.draft} credits each`, onSelect: () => setLook('draft') },
              { id: 'final', label: 'Final', hint: `${COST.final} credits each`, onSelect: () => setLook('final') },
            ]}
          />
          <span className="vt-grow" />
          <PlainMenu
            label={ahead ? 'Go ahead' : 'Ask first'}
            icon={ahead ? <BoltIcon /> : <HandIcon />}
            name="Before it spends"
            align="end"
            items={[
              {
                id: 'ask',
                label: 'Ask first',
                icon: <HandIcon />,
                hint: 'Shows a plan',
                onSelect: () => setAhead(false),
              },
              {
                id: 'go',
                label: 'Go ahead',
                icon: <BoltIcon />,
                hint: 'Starts at once',
                onSelect: () => setAhead(true),
              },
            ]}
          />
          <IconButton
            label={listening ? 'Stop listening' : 'Say it'}
            aria-pressed={listening}
            onClick={() => setListening(!listening)}
          >
            <Mic aria-hidden />
          </IconButton>
          <button type="submit" className="vt-send" aria-label="Send" aria-disabled={!ready || undefined}>
            <ArrowUp aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}

/** A menu whose key is only words in the box's own row. */
function PlainMenu({
  label,
  name,
  tag,
  icon,
  items,
  align,
}: {
  label: string;
  name: string;
  tag?: string;
  icon?: React.ReactNode;
  items: React.ComponentProps<typeof Menu>['items'];
  align?: 'start' | 'end';
}) {
  return (
    <span className="vt-plain" title={name}>
      {icon}
      <Menu label={label} look={{ variant: 'tertiary', size: 'small' }} side="top" align={align} items={items} />
      {tag && (
        <span className="vt-tag" aria-hidden>
          {tag}
        </span>
      )}
    </span>
  );
}
