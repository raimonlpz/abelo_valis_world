import type { StationContent } from '../../../config/stations.ts'
import { Field, linkClass, Section } from './primitives.tsx'

type Props = { content: Extract<StationContent, { type: 'contact' }> }

export function Contact({ content }: Props) {
  const { representation: rep, directEmail, socials } = content

  return (
    <>
      <Section title="Representación">
        <p className="mb-4 font-serif text-3xl leading-tight">{rep.agency}</p>
        <dl>
          <Field label="Agente">{rep.agentName}</Field>
          <Field label="Email">
            <a className={linkClass} href={`mailto:${rep.email}`}>
              {rep.email}
            </a>
          </Field>
          <Field label="Teléfono">
            <a className={linkClass} href={`tel:${rep.phone.replace(/\s/g, '')}`}>
              {rep.phone}
            </a>
          </Field>
        </dl>
      </Section>

      <Section title="Contacto directo">
        <a
          className={`font-serif text-3xl break-all italic ${linkClass}`}
          href={`mailto:${directEmail}`}
        >
          {directEmail}
        </a>
      </Section>

      <Section title="Perfiles">
        <ul>
          {socials.map((social) => (
            <li key={social.label} className="border-b border-bone/10 last:border-b-0">
              <a
                href={social.url}
                target="_blank"
                rel="noreferrer"
                className="grid grid-cols-[7rem_1fr_auto] gap-4 py-3 text-xs transition-colors hover:bg-bone/5"
              >
                <span className="tracking-[0.15em] text-bone/50 uppercase">{social.label}</span>
                <span>{social.handle}</span>
                <span aria-hidden>↗</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
