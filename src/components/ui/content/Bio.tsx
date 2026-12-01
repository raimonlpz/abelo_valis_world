import type { StationContent } from '../../../config/stations.ts'
import { useAsset } from '../useAsset.ts'
import { actionClass, Field, Section } from './primitives.tsx'

type Props = { content: Extract<StationContent, { type: 'bio' }> }

export function Bio({ content }: Props) {
  const cv = useAsset(content.cvPdfUrl)

  return (
    <>
      <div className="mb-6 max-w-prose space-y-4 font-serif text-xl leading-snug">
        {content.bioParagraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <dl className="mb-6">
        <Field label="Base">{content.location}</Field>
        <Field label="Idiomas">{content.languages.join(' · ')}</Field>
        <Field label="Destrezas">{content.skills.join(' · ')}</Field>
      </dl>

      <Section title="Filmografía">
        <ol>
          {content.filmography.map((item) => (
            <li
              key={`${item.year}-${item.title}`}
              className="grid grid-cols-[3.5rem_1fr] gap-4 border-b border-bone/10 py-4 first:pt-0 last:border-b-0"
            >
              <span className="pt-1 text-xs tabular-nums text-bone/50">{item.year}</span>
              <div>
                <p className="font-serif text-2xl leading-tight italic">{item.title}</p>
                <p className="mt-1 text-[10px] leading-relaxed tracking-[0.2em] text-bone/60 uppercase">
                  {item.format} — {item.role}
                  <br />
                  Dir. {item.director}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Currículum">
        {cv === 'ready' ? (
          <a className={actionClass} href={content.cvPdfUrl} download>
            Descargar CV (PDF) <span aria-hidden>↓</span>
          </a>
        ) : (
          <p className="text-xs text-bone/50">
            {cv === 'checking' ? 'Comprobando…' : `PDF pendiente: ${content.cvPdfUrl}`}
          </p>
        )}
      </Section>
    </>
  )
}
