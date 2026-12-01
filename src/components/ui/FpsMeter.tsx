import { useEffect, useRef } from 'react'

/** Escribe directamente en el DOM para no provocar renders de React. */
export function FpsMeter() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frames = 0
    let since = performance.now()
    let handle = requestAnimationFrame(function tick(now) {
      frames++
      if (now - since >= 500) {
        if (ref.current) ref.current.textContent = String(Math.round((frames * 1000) / (now - since)))
        frames = 0
        since = now
      }
      handle = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(handle)
  }, [])

  return (
    <div className="flex items-baseline gap-2 border border-bone/25 bg-ink/70 px-3 py-1">
      <span ref={ref} className="min-w-[3ch] text-right text-sm tabular-nums">
        —
      </span>
      <span className="text-[10px] tracking-[0.25em] text-bone/60">FPS</span>
    </div>
  )
}
