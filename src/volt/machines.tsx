'use client';

import type { Dispatch } from 'react';

import { Button, RollingNumber } from '@/parts/kit/ui';
import { figure } from './account';
import { DotMachine, DotWait } from './dots';
import { MACHINES, type Action, type State } from './store';

/** Machines by the minute. A card is the machine itself: asleep, starting, or awake with its meter running. */
export function Machines({ state, send, onTopUp }: { state: State; send: Dispatch<Action>; onTopUp: () => void }) {
  const rate = state.rentals.reduce(
    (sum, rental) => sum + (rental.phase === 'on' ? MACHINES.find((item) => item.id === rental.machine)!.rate : 0),
    0,
  );
  return (
    <div className="vt-page">
      <header className="vt-head">
        <h1>Machines</h1>
        <p className="vt-head-line" role="status">
          {rate
            ? `Using ${rate} credits a minute. That is ${figure(Math.floor(state.credits / rate))} minutes more.`
            : 'Paid by the minute. Nothing runs until you start it.'}
        </p>
      </header>
      <ul className="vt-machines">
        {MACHINES.map((machine) => {
          const rental = state.rentals.find((item) => item.machine === machine.id);
          const awake = !!rental;
          const starting = rental?.phase === 'starting';
          const poor = state.credits < machine.rate;
          return (
            <li key={machine.id} className="vt-card vt-machine" data-on={awake || undefined}>
              <div className="vt-machine-art">
                <DotMachine look={machine.look} awake={awake} up={rental?.up ?? 1} />
                <span className="vt-power" role="img" aria-label={`Power ${machine.power} of 4`}>
                  {[1, 2, 3, 4].map((step) => (
                    <i key={step} data-lit={step <= machine.power || undefined} />
                  ))}
                </span>
              </div>
              <div className="vt-machine-words">
                <h2>
                  {machine.name}
                  <span>{machine.memory}</span>
                </h2>
                <p>{machine.good}</p>
              </div>
              <div className="vt-machine-foot">
                {rental && !starting ? (
                  <span className="vt-meter">
                    <b>
                      <RollingNumber value={`${Math.floor(rental.minutes)} min`} />
                    </b>
                    <span>{figure(Math.floor(rental.minutes) * machine.rate)} credits</span>
                  </span>
                ) : (
                  <span className="vt-meter">
                    <b>{machine.rate} credits</b>
                    <span>a minute</span>
                  </span>
                )}
                {!rental && (
                  <Button onClick={() => (poor ? onTopUp() : send({ type: 'rent', machine: machine.id }))}>
                    {poor ? 'Top up' : 'Start'}
                  </Button>
                )}
                {rental && (
                  <Button onClick={() => send({ type: 'release', rental: rental.id })}>
                    {starting ? (
                      <>
                        <DotWait label="Starting" />
                        Cancel
                      </>
                    ) : (
                      'Stop'
                    )}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {state.rentals.length > 0 && <p className="vt-fine">In this demo a second counts as a minute.</p>}
    </div>
  );
}
