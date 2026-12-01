import { useEffect, useRef, useState } from 'react'
import { STATION_LIST, type StationConfig } from '../../config/stations.ts'
import { usePortfolioStore } from '../../store/usePortfolioStore.ts'

const RADIUS = 66
const RIM = RADIUS - 10
const PIXELS_PER_METER = 11

/**
 * Radar centrado en el jugador y orientado con la cámara (arriba = al frente).
 * Se actualiza escribiendo en el SVG desde una suscripción: cero renders por frame.
 */
export function HudRadar() {
  const blips = useRef(new Map<string, SVGGElement>())
  const arrow = useRef<SVGPathElement>(null)
  const north = useRef<SVGGElement>(null)
  const nearby = usePortfolioStore((s) => s.nearbyStation)
  const openStation = usePortfolioStore((s) => s.openStation)
  const [hovered, setHovered] = useState<StationConfig | null>(null)

  useEffect(() => {
    const draw = () => {
      const { playerPosition, playerRotationY, cameraYaw } = usePortfolioStore.getState()
      const cos = Math.cos(cameraYaw)
      const sin = Math.sin(cameraYaw)

      for (const station of STATION_LIST) {
        const dx = station.position[0] - playerPosition[0]
        const dz = station.position[2] - playerPosition[2]
        // Mundo → pantalla: derecha de cámara = +x, frente de cámara = -y.
        let x = (dx * cos - dz * sin) * PIXELS_PER_METER
        let y = (dx * sin + dz * cos) * PIXELS_PER_METER
        const length = Math.hypot(x, y)
        if (length > RIM) {
          x *= RIM / length
          y *= RIM / length
        }
        blips.current.get(station.id)?.setAttribute('transform', `translate(${x} ${y})`)
      }

      // Rumbo del avatar relativo a la cámara (0 = hacia arriba, sentido horario).
      const heading = 180 + ((cameraYaw - playerRotationY) * 180) / Math.PI
      arrow.current?.setAttribute('transform', `rotate(${heading})`)
      north.current?.setAttribute('transform', `rotate(${(cameraYaw * 180) / Math.PI})`)
    }
    draw()
    return usePortfolioStore.subscribe(draw)
  }, [])

  return (
    <nav aria-label="Radar de estaciones" className="flex flex-col items-end gap-1.5">
      <svg
        viewBox={`${-RADIUS} ${-RADIUS} ${RADIUS * 2} ${RADIUS * 2}`}
        className="pointer-events-auto size-33 overflow-visible"
      >
        <circle r={RADIUS - 0.5} fill="#09090b" fillOpacity={0.72} stroke="#e9e2d5" strokeOpacity={0.4} />
        <circle r={RADIUS / 2} fill="none" stroke="#e9e2d5" strokeOpacity={0.12} />
        <path
          d={`M${-RADIUS} 0H${RADIUS}M0 ${-RADIUS}V${RADIUS}`}
          stroke="#e9e2d5"
          strokeOpacity={0.08}
        />
        <g ref={north}>
          <path d={`M0 ${-RADIUS}v7`} stroke="#e9e2d5" strokeWidth={1.5} />
        </g>
        <path ref={arrow} d="M0 -8L5.5 6L0 3L-5.5 6Z" fill="#e9e2d5" />

        {STATION_LIST.map((station) => (
          <g
            key={station.id}
            ref={(el) => {
              if (el) blips.current.set(station.id, el)
              else blips.current.delete(station.id)
            }}
            role="button"
            tabIndex={0}
            aria-label={`${station.label}: ${station.promptAction}`}
            className="group cursor-pointer outline-none"
            onClick={() => openStation(station.id)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.currentTarget.blur()
              openStation(station.id)
            }}
            onPointerEnter={() => setHovered(station)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(station)}
            onBlur={() => setHovered(null)}
          >
            {/* Área táctil amplia, invisible. */}
            <circle r={12} fill="transparent" />
            <rect
              x={-4}
              y={-4}
              width={8}
              height={8}
              fill={station.radarColor}
              transform="rotate(45)"
            />
            <rect
              x={-7}
              y={-7}
              width={14}
              height={14}
              fill="none"
              stroke={station.radarColor}
              transform="rotate(45)"
              className={`group-hover:opacity-100 group-focus-visible:opacity-100 ${
                nearby === station.id ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </g>
        ))}
      </svg>
      <p className="h-4 text-[9px] tracking-[0.25em] text-bone/70 uppercase">
        {hovered ? `${hovered.index} — ${hovered.label}` : ''}
      </p>
    </nav>
  )
}
