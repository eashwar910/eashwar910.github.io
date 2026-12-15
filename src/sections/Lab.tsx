import { useState } from 'react';
import FallowGame from '../lab/FallowGame';
import FruitGame from '../lab/FruitGame';
import RadicleGame from '../lab/RadicleGame';
import { getBest, saveBest, type GameId } from '../lab/storage';
import { btn } from '../lab/styles';
import Cloth from '../site/Cloth';

const GAMES: { id: GameId; title: string; blurb: string; unit: string }[] = [
  {
    id: 'radicle',
    title: 'Measure the Radicle',
    blurb: 'Measure five seedling roots. Echoes my soybean seed work.',
    unit: '/ 500',
  },
  {
    id: 'fruit',
    title: 'Ripe or Rotten?',
    blurb: 'Sort ten fruit cards against a simulated bot. Echoes my rotten fruit detector.',
    unit: '/ 10',
  },
  {
    id: 'fallow',
    title: 'Fallow Finder',
    blurb: 'Tap fields while they are workable. Echoes my final-year project.',
    unit: 'pts',
  },
];

/** A cutting mat with three pattern pieces on it. */
export default function Lab() {
  const [game, setGame] = useState<GameId | null>(null);
  const [bests, setBests] = useState<Record<GameId, number | null>>(() => ({
    radicle: getBest('radicle'),
    fruit: getBest('fruit'),
    fallow: getBest('fallow'),
  }));
  const finish = (id: GameId) => (score: number) => setBests((b) => ({ ...b, [id]: saveBest(id, score) }));
  const active = GAMES.find((g) => g.id === game);

  return (
    <Cloth id="lab" title="The Lab" className="mat bg-forest text-rice">
      {active ? (
        <div className="mx-auto max-w-2xl">
          <button type="button" className={`${btn} mb-6`} onClick={() => setGame(null)}>
            Back to the Lab
          </button>
          <h3 className="mb-6 text-4xl font-extrabold leading-none">{active.title}</h3>
          {game === 'radicle' && <RadicleGame onFinish={finish('radicle')} />}
          {game === 'fruit' && <FruitGame onFinish={finish('fruit')} />}
          {game === 'fallow' && <FallowGame onFinish={finish('fallow')} />}
        </div>
      ) : (
        <>
          <p className="lead max-w-[52ch]">
            Three small games, each under two minutes. They are playful demos, not real model output. Your
            best scores are saved in this browser only.
          </p>
          <ul className="pattern-pieces">
            {GAMES.map((g) => (
              <li key={g.id}>
                <h3>{g.title}</h3>
                <p className="flex-1">{g.blurb}</p>
                <p className="tabular-nums">
                  Best: {bests[g.id] === null ? 'none yet' : `${bests[g.id]} ${g.unit}`}
                </p>
                <button
                  type="button"
                  className="stitched-button justify-center"
                  onClick={() => setGame(g.id)}
                >
                  Play
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Cloth>
  );
}
