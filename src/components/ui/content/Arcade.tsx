import { useState } from 'react'
import type { StationContent } from '../../../config/stations.ts'
import { useAsset } from '../useAsset.ts'
import { actionClass, Pending } from './primitives.tsx'

type Content = Extract<StationContent, { type: 'arcade' }>
type Game = Content['games'][number]

function Screen({ game }: { game: Game }) {
  const status = useAsset(game.embedUrl)
  const [running, setRunning] = useState(false)

  if (status === 'missing') {
    return <Pending label="Cartucho no insertado" path={game.embedUrl} className="aspect-[4/3]" />
  }

  return (
    <div className="flex aspect-[4/3] items-center justify-center">
      {running ? (
        <iframe src={game.embedUrl} title={game.title} sandbox="allow-scripts" className="size-full" />
      ) : (
        <button
          type="button"
          className={actionClass}
          disabled={status !== 'ready'}
          onClick={() => setRunning(true)}
        >
          {status === 'ready' ? '▶ Insert coin' : 'Leyendo…'}
        </button>
      )}
    </div>
  )
}

export function Arcade({ content }: { content: Content }) {
  const [selected, setSelected] = useState(0)
  const game = content.games[selected]

  return (
    <>
      <p className="mb-6 font-serif text-xl italic">{content.tagline}</p>

      <div className="border border-bone/40">
        <div className="flex justify-between border-b border-bone/40 bg-bone px-3 py-1 text-[10px] tracking-[0.25em] text-ink uppercase">
          <span>AV-OS / Archivo</span>
          <span>{content.games.length} ficheros</span>
        </div>

        <ul role="listbox" aria-label="Juegos">
          {content.games.map((item, i) => (
            <li key={item.id} role="option" aria-selected={i === selected}>
              <button
                type="button"
                onClick={() => setSelected(i)}
                className={`flex w-full cursor-pointer gap-4 border-b border-bone/20 px-3 py-3 text-left text-xs ${
                  i === selected ? 'bg-bone/10' : 'hover:bg-bone/5'
                }`}
              >
                <span aria-hidden>{i === selected ? '>' : ' '}</span>
                <span className="tabular-nums text-bone/50">{String(i + 1).padStart(2, '0')}</span>
                <span className="tracking-[0.2em]">{item.title}.EXE</span>
              </button>
            </li>
          ))}
        </ul>

        {game && (
          <div className="p-3">
            <p className="mb-3 text-xs leading-relaxed text-bone/75">{game.description}</p>
            <Screen key={game.id} game={game} />
          </div>
        )}
      </div>
    </>
  )
}
