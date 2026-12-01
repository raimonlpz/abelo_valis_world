import type { ReactNode } from 'react'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-bone/20 py-6">
      <h3 className="mb-4 text-[10px] tracking-[0.3em] text-bone/50 uppercase">{title}</h3>
      {children}
    </section>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-4 border-b border-bone/10 py-2 text-xs last:border-b-0">
      <dt className="tracking-[0.15em] text-bone/50 uppercase">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

export const linkClass =
  'underline decoration-bone/30 underline-offset-4 transition-colors hover:decoration-bone'

export const actionClass =
  'inline-flex cursor-pointer items-center gap-3 border border-bone/50 px-5 py-3 text-[11px] tracking-[0.25em] uppercase transition-colors hover:bg-bone hover:text-ink'

/** Marco para material que aún no está en /public. */
export function Pending({ label, path, className = '' }: { label: string; path: string; className?: string }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 border border-dashed border-bone/25 p-4 text-center ${className}`}
    >
      <span className="font-serif text-lg text-bone/70 italic">{label}</span>
      <span className="text-[10px] break-all text-bone/40">{path}</span>
    </div>
  )
}
