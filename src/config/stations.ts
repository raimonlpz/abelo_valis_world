
export type StationId =
  | 'videobook'
  | 'arcade'
  | 'bio'
  | 'contact'
  | 'gallery';

export type Vec3 = [number, number, number];

export type StationSfxKey =
  | 'crt_on'
  | 'arcade_coin'
  | 'paper_rustle'
  | 'phone_ring'
  | 'camera_shutter';

export interface CameraFocusConfig {
  position: Vec3;
  target: Vec3;
  fov?: number;
}

export interface SimpleColliderBox {
  size: Vec3;
  offset: Vec3;
}

export interface FilmographyItem {
  year: string;
  title: string;
  role: string;
  director: string;
  format: 'Largometraje' | 'Cortometraje' | 'Serie' | 'Teatro' | 'Videoclip';
}

export interface GalleryItem {
  id: string;
  src: string;
  caption: string;
  aspect: 'portrait' | 'landscape';
}

export type StationContent =
  | {
      type: 'videobook';
      headline: string;
      year: string;
      duration: string;
      crtLoopUrl: string;
      fullReelUrl: string;
      notes: string;
    }
  | {
      type: 'arcade';
      headline: string;
      tagline: string;
      games: Array<{
        id: string;
        title: string;
        description: string;
        embedUrl: string;
      }>;
    }
  | {
      type: 'bio';
      headline: string;
      location: string;
      languages: string[];
      skills: string[];
      bioParagraphs: string[];
      filmography: FilmographyItem[];
      cvPdfUrl: string;
    }
  | {
      type: 'contact';
      headline: string;
      representation: {
        agency: string;
        agentName: string;
        email: string;
        phone: string;
      };
      directEmail: string;
      socials: Array<{
        label: string;
        handle: string;
        url: string;
      }>;
    }
  | {
      type: 'gallery';
      headline: string;
      photographerCredit: string;
      photos: GalleryItem[];
    };

export interface StationConfig {
  id: StationId;
  index: string;
  label: string;
  promptAction: string;
  modelPath: string;
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  triggerRadius: number;
  collider?: SimpleColliderBox;
  cameraFocus: CameraFocusConfig;
  radarColor: string;
  sfx: StationSfxKey;
  content: StationContent;
}

export const STATIONS: Record<StationId, StationConfig> = {
  videobook: {
    id: 'videobook',
    index: '01',
    label: 'VIDEOBOOK',
    promptAction: 'Ver Reel',
    modelPath: '/models/tv-crt.glb',
    position: [-2.3, 0, -3.15],
    rotation: [0, 0.35, 0],
    // La TV real mide 60 cm: a escala 1 se perdía en una sala de 8 × 8 m.
    scale: [1.35, 1.35, 1.35],
    triggerRadius: 2.1,
    collider: {
      size: [0.66, 1.02, 0.52],
      offset: [0, 0.51, 0],
    },
    cameraFocus: {
      position: [-1.48, 1.25, -1.22],
      target: [-2.3, 1.02, -3.15],
      fov: 40,
    },
    radarColor: '#38bdf8',
    sfx: 'crt_on',
    content: {
      type: 'videobook',
      headline: 'Acting Reel — Abelo Valis',
      year: '2026',
      duration: '02:45',
      crtLoopUrl: '/media/reel-crt-loop.mp4',
      fullReelUrl: 'https://vimeo.com/000000000',
      notes: 'Selección de escenas en español e inglés. Drama contemporáneo y cine de autor.',
    },
  },

  arcade: {
    id: 'arcade',
    index: '02',
    label: 'ARCADE',
    promptAction: 'Jugar',
    modelPath: '/models/arcade.glb',
    position: [2.75, 0, -3.05],
    rotation: [0, -0.48, 0],
    // 2,16 m: algo más grande que una real para que domine su esquina.
    scale: [1.2, 1.2, 1.2],
    triggerRadius: 2.0,
    collider: {
      size: [0.56, 1.8, 0.7],
      offset: [0, 0.9, 0],
    },
    cameraFocus: {
      position: [1.6, 1.75, -0.84],
      target: [2.61, 1.42, -2.78],
      fov: 46,
    },
    radarColor: '#a855f7',
    sfx: 'arcade_coin',
    content: {
      type: 'arcade',
      headline: 'Archivo Interactivo & Minijuegos',
      tagline: 'Experimentos jugables rescatados de abelovalis.net',
      games: [
        {
          id: 'casting-run',
          title: 'AUDITION RUSH',
          description: 'Cruza la ciudad antes de que cierre la sala de casting.',
          embedUrl: '/games/audition-rush/index.html',
        },
        {
          id: 'script-memory',
          title: 'COLD READ',
          description: 'Memoriza las líneas bajo presión antes de que griten acción.',
          embedUrl: '/games/cold-read/index.html',
        },
      ],
    },
  },

  bio: {
    id: 'bio',
    index: '03',
    label: 'BIO / CV',
    promptAction: 'Leer Dossier',
    modelPath: '/models/desk.glb',
    position: [3.45, 0, 0.65],
    rotation: [0, -Math.PI / 2, 0],
    scale: [1, 1, 1],
    triggerRadius: 2.2,
    collider: {
      size: [2.0, 0.8, 0.95],
      offset: [0, 0.4, 0],
    },
    cameraFocus: {
      // Escritorio completo: PC, guiones, jarrón y el póster de Cassavetes.
      position: [1.75, 1.7, 0.48],
      target: [3.45, 0.95, 0.5],
      fov: 48,
    },
    radarColor: '#f59e0b',
    sfx: 'paper_rustle',
    content: {
      type: 'bio',
      headline: 'Abelo Valis',
      location: 'Madrid / Barcelona / Berlín',
      languages: ['Español (Nativo)', 'Inglés (Bilingüe)', 'Francés (Conversacional)'],
      skills: ['Boxeo', 'Guitarra eléctrica', 'Conducción', 'Expresión corporal'],
      bioParagraphs: [
        'Actor formado entre Madrid y Berlín, con recorrido en cine independiente, narrativa visual experimental y proyectos internacionales.',
        'Su trabajo explora personajes contenidos, físicos y emocionalmente ambiguos, colaborando habitualmente con directores emergentes de la escena europea.',
      ],
      filmography: [
        {
          year: '2026',
          title: 'Título del Proyecto I',
          role: 'Protagonista',
          director: 'Dirección por confirmar',
          format: 'Largometraje',
        },
        {
          year: '2025',
          title: 'Título del Proyecto II',
          role: 'Reparto',
          director: 'Dirección por confirmar',
          format: 'Serie',
        },
        {
          year: '2024',
          title: 'Título del Cortometraje',
          role: 'Protagonista',
          director: 'Dirección por confirmar',
          format: 'Cortometraje',
        },
      ],
      cvPdfUrl: '/docs/Abelo-Valis-CV-2026.pdf',
    },
  },

  contact: {
    id: 'contact',
    index: '04',
    label: 'CONTACTO',
    promptAction: 'Descolgar',
    modelPath: '/models/phone.glb',
    position: [2.25, 0, 2.85],
    rotation: [0, -2.45, 0],
    scale: [1, 1, 1],
    triggerRadius: 1.85,
    collider: {
      size: [0.52, 0.75, 0.52],
      offset: [0, 0.375, 0],
    },
    cameraFocus: {
      position: [1.55, 1.18, 2.15],
      target: [2.25, 0.66, 2.85],
      fov: 36,
    },
    radarColor: '#ef4444',
    sfx: 'phone_ring',
    content: {
      type: 'contact',
      headline: 'Representación & Booking',
      representation: {
        agency: 'Nombre de Agencia / Management',
        agentName: 'Nombre del Representante',
        email: 'booking@agencia-ejemplo.com',
        phone: '+34 600 000 000',
      },
      directEmail: 'hola@abelovalis.net',
      socials: [
        { label: 'IMDb', handle: 'Abelo Valis', url: 'https://www.imdb.com/' },
        { label: 'Instagram', handle: '@abelovalis', url: 'https://www.instagram.com/' },
        { label: 'Vimeo', handle: 'abelovalis', url: 'https://vimeo.com/' },
      ],
    },
  },

  gallery: {
    id: 'gallery',
    index: '05',
    label: 'HEADSHOTS',
    promptAction: 'Examinar Fotos',
    modelPath: '/models/posters.glb',
    position: [-3.88, 1.65, 0.35],
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    triggerRadius: 2.2,
    cameraFocus: {
      position: [-2.15, 1.62, 0.35],
      target: [-3.88, 1.65, 0.35],
      fov: 44,
    },
    radarColor: '#e2e8f0',
    sfx: 'camera_shutter',
    content: {
      type: 'gallery',
      headline: 'Book & Polaroids',
      photographerCredit: 'Fotografía analógica 35mm / Estudio',
      photos: [
        {
          id: 'hs-01',
          src: '/images/headshot-01.jpg',
          caption: 'Retrato B&N — 35mm',
          aspect: 'portrait',
        },
        {
          id: 'hs-02',
          src: '/images/headshot-02.jpg',
          caption: 'Luz natural exterior',
          aspect: 'portrait',
        },
        {
          id: 'hs-03',
          src: '/images/headshot-03.jpg',
          caption: 'Still de rodaje',
          aspect: 'landscape',
        },
      ],
    },
  },
};

export const STATION_LIST: StationConfig[] = Object.values(STATIONS);

export function getStationById(id: StationId | null): StationConfig | null {
  if (!id) return null;
  return STATIONS[id] ?? null;
}
