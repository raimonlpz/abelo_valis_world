import { useState } from 'react'
import type { GalleryItem, StationContent } from '../../../config/stations.ts'
import { Pending } from './primitives.tsx'

type Props = { content: Extract<StationContent, { type: 'gallery' }> }

function Photo({ photo, index }: { photo: GalleryItem; index: number }) {
  const [failed, setFailed] = useState(false)
  const landscape = photo.aspect === 'landscape'
  const frame = landscape ? 'aspect-[3/2]' : 'aspect-[2/3]'

  return (
    <figure className={landscape ? 'col-span-2' : ''}>
      <div className="border border-bone/25 p-1.5">
        {failed ? (
          <Pending label="Revelando" path={photo.src} className={frame} />
        ) : (
          <img
            src={photo.src}
            alt={photo.caption}
            loading="lazy"
            onError={() => setFailed(true)}
            className={`w-full object-cover ${frame}`}
          />
        )}
      </div>
      <figcaption className="mt-2 flex gap-3 text-[10px] tracking-[0.2em] text-bone/60 uppercase">
        <span className="tabular-nums">{String(index + 1).padStart(2, '0')}</span>
        <span>{photo.caption}</span>
      </figcaption>
    </figure>
  )
}

export function Gallery({ content }: Props) {
  return (
    <>
      <p className="mb-6 font-serif text-xl italic">{content.photographerCredit}</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6">
        {content.photos.map((photo, i) => (
          <Photo key={photo.id} photo={photo} index={i} />
        ))}
      </div>
    </>
  )
}
