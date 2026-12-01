import type { StationContent } from '../../../config/stations.ts'
import { useAsset } from '../useAsset.ts'
import { actionClass, Field, Pending, Section } from './primitives.tsx'

type Props = { content: Extract<StationContent, { type: 'videobook' }> }

export function Videobook({ content }: Props) {
  const loop = useAsset(content.crtLoopUrl)

  return (
    <>
      <figure className="mb-6">
        <div className="border border-bone/30 p-1.5">
          {loop === 'ready' ? (
            <video
              src={content.crtLoopUrl}
              className="aspect-video w-full object-cover"
              autoPlay
              loop
              muted
              playsInline
            />
          ) : (
            <Pending label="Señal de vídeo pendiente" path={content.crtLoopUrl} className="aspect-video" />
          )}
        </div>
        <figcaption className="mt-2 flex justify-between text-[10px] tracking-[0.25em] text-bone/50 uppercase">
          <span>CH 03 — Avance</span>
          <span className="tabular-nums">TC {content.duration}</span>
        </figcaption>
      </figure>

      <dl>
        <Field label="Año">{content.year}</Field>
        <Field label="Duración">{content.duration}</Field>
      </dl>

      <Section title="Notas">
        <p className="mb-6 max-w-prose font-serif text-xl leading-snug">{content.notes}</p>
        <a className={actionClass} href={content.fullReelUrl} target="_blank" rel="noreferrer">
          Ver reel completo <span aria-hidden>↗</span>
        </a>
      </Section>
    </>
  )
}
