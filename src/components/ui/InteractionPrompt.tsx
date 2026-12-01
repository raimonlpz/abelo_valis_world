import { getStationById } from '../../config/stations.ts'
import { usePortfolioStore } from '../../store/usePortfolioStore.ts'

export function InteractionPrompt() {
  const station = getStationById(usePortfolioStore((s) => s.nearbyStation))
  const isTouch = usePortfolioStore((s) => s.isTouch)
  const openStation = usePortfolioStore((s) => s.openStation)

  if (!station) return null

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 flex justify-center px-6 ${
        isTouch ? 'bottom-[calc(env(safe-area-inset-bottom,0px)+11rem)]' : 'bottom-20'
      }`}
    >
      <button
        key={station.id}
        type="button"
        onClick={(e) => {
          e.currentTarget.blur()
          openStation(station.id)
        }}
        className="animate-rise pointer-events-auto flex cursor-pointer items-stretch border border-bone/40 bg-ink/85 transition-colors hover:border-bone"
      >
        <span
          className="flex min-w-12 items-center justify-center border-r border-bone/40 px-3 text-xs"
          style={{ color: station.radarColor }}
        >
          {isTouch ? station.index : '[E]'}
        </span>
        <span className="px-5 py-2.5 text-left">
          <span className="block text-[9px] tracking-[0.3em] text-bone/55 uppercase">
            {station.label}
          </span>
          <span className="block font-serif text-xl leading-tight italic">
            {station.promptAction}
          </span>
        </span>
      </button>
    </div>
  )
}
