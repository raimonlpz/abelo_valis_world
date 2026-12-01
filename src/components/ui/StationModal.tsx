import { useEffect, useRef } from 'react'
import { getStationById, type StationContent } from '../../config/stations.ts'
import { usePortfolioStore } from '../../store/usePortfolioStore.ts'
import { Arcade } from './content/Arcade.tsx'
import { Bio } from './content/Bio.tsx'
import { Contact } from './content/Contact.tsx'
import { Gallery } from './content/Gallery.tsx'
import { Videobook } from './content/Videobook.tsx'

function Content({ content }: { content: StationContent }) {
  switch (content.type) {
    case 'videobook':
      return <Videobook content={content} />
    case 'arcade':
      return <Arcade content={content} />
    case 'bio':
      return <Bio content={content} />
    case 'contact':
      return <Contact content={content} />
    case 'gallery':
      return <Gallery content={content} />
  }
}

/**
 * Split-screen en escritorio (pieza 3D a la izquierda) y hoja inferior en móvil.
 * Las medidas del panel deben coincidir con INTERACTION en roomConfig.
 */
export function StationModal() {
  // Solo se abre cuando la cámara ha llegado.
  const station = getStationById(
    usePortfolioStore((s) => (s.cameraMode === 'focused' ? s.activeStation : null)),
  )
  const closeStation = usePortfolioStore((s) => s.closeStation)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (station) closeButton.current?.focus({ preventScroll: true })
  }, [station])

  if (!station) return null

  return (
    <div
      // Sin puntero fuera del panel: deja usar la pieza 3D (p. ej. la web del PC).
      className="pointer-events-none absolute inset-0 z-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-title"
    >
      <p className="animate-rise pointer-events-none absolute bottom-6 left-6 hidden border-t border-bone/30 pt-2 text-[10px] tracking-[0.3em] text-bone/70 uppercase md:block">
        {station.index} — {station.label}
      </p>

      <div className="animate-panel-up md:animate-panel-side pointer-events-auto absolute inset-x-0 bottom-0 flex h-[62%] flex-col border-t border-bone/35 bg-ink md:inset-y-0 md:left-auto md:h-auto md:w-1/2 md:border-t-0 md:border-l">
        <header className="flex items-stretch justify-between border-b border-bone/35">
          <p className="flex items-center gap-4 px-6 text-[10px] tracking-[0.3em] uppercase md:px-12">
            <span style={{ color: station.radarColor }}>{station.index}</span>
            <span className="text-bone/60">{station.label}</span>
          </p>
          <button
            ref={closeButton}
            type="button"
            onClick={closeStation}
            className="cursor-pointer border-l border-bone/35 px-6 py-4 text-[10px] tracking-[0.3em] uppercase transition-colors hover:bg-bone hover:text-ink"
          >
            <span className="hidden md:inline">Esc — </span>Cerrar
          </button>
        </header>

        <div
          key={station.id}
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-6 pt-6 pb-[calc(env(safe-area-inset-bottom,0px)+2.5rem)] select-text md:px-12 md:pt-10"
        >
          <h2 id="station-title" className="mb-6 font-serif text-4xl leading-[0.95] md:text-6xl">
            {station.content.headline}
          </h2>
          <Content content={station.content} />
        </div>
      </div>
    </div>
  )
}
