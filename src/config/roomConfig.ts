import type { StationId } from './stations.ts'

/**
 * Fuente única de verdad para dimensiones, luz, cámara, personaje y rendimiento.
 * Unidades en metros. Origen en el centro del suelo; +Y arriba.
 * El ventanal está en la pared oeste (-X).
 */

export const ROOM = {
  width: 8, // eje X
  depth: 8, // eje Z
  height: 3.6,
  wallThickness: 0.2,
} as const

export const WINDOW = {
  width: 2.8, // extensión en Z
  sillHeight: 0.85,
  headHeight: 2.75,
  // Desplazado al norte: el tramo sur de la pared es de la estación «gallery».
  centerZ: -2.15,
  frame: 0.07,
} as const

export const BLINDS = {
  pitch: 0.105, // separación vertical entre lamas
  slatDepth: 0.085,
  slatThickness: 0.004,
  tilt: 0.2, // radianes
  inset: 0.05, // distancia desde la cara interior de la pared hacia fuera
} as const

export type Wall = 'north' | 'south' | 'east' | 'west'

export interface PosterConfig {
  src: string
  wall: Wall
  /** Coordenada a lo largo de la pared: x en norte/sur, z en este/oeste. */
  along: number
  /** Altura del centro (se ignora en `leaning`, que apoya en el suelo). */
  y: number
  /** Alto del papel en metros; el ancho sale de la proporción de la imagen. */
  height: number
  /**
   * framed  → marco fino pegado a la pared
   * pinned  → papel suelto sujeto con cinta
   * leaning → enmarcado, apoyado en el suelo contra la pared
   */
  style: 'framed' | 'pinned' | 'leaning'
  frameColor?: string
  /** Giro en el plano de la pared (radianes): colgado a mano. */
  tilt?: number
  /** Inclinación hacia la pared, sólo para `leaning` (radianes). */
  lean?: number
}

/** Pósters repartidos en estilo «salón»: alturas, tamaños y acabados distintos. */
export const POSTERS: PosterConfig[] = [
  // Norte, entre Videobook y Arcade: pieza principal + una pequeña desalineada.
  {
    src: '/misc/film-poster.webp',
    wall: 'north',
    along: -0.35,
    y: 1.78,
    height: 1.3,
    style: 'framed',
    tilt: -0.012,
  },
  {
    src: '/misc/film-poster-2.webp',
    wall: 'north',
    along: 0.88,
    y: 2.02,
    height: 0.7,
    style: 'pinned',
    tilt: 0.035,
  },
  // Este, sobre el escritorio de Bio.
  {
    src: '/misc/film-poster-3.webp',
    wall: 'east',
    along: 0.6,
    y: 1.9,
    height: 0.98,
    style: 'framed',
    frameColor: '#3b2b1f',
    tilt: 0.008,
  },
  // Sur, apoyado en el suelo, como pendiente de colgar.
  {
    src: '/misc/film-poster-4.webp',
    wall: 'south',
    along: -1.5,
    y: 0,
    height: 1.12,
    style: 'leaning',
    tilt: 0.01,
    lean: 0.13,
  },
]

/** Alfombra kilim pequeña, girada y cruzando el haz de la ventana. */
export const RUG = {
  width: 1.3,
  length: 1.95,
  thickness: 0.016,
  center: [-0.55, -0.75] as [number, number], // x, z
  rotationY: 0.21,
  fringe: 0.075,
  /** Semilla del dibujo y del desgaste: cámbiala para otra alfombra. */
  seed: 1979,
} as const

export interface BeamConfig {
  x: number
  width: number
  depth: number
  /** Cuánto cuelga respecto a las demás (flecha de la madera vieja). */
  sag: number
  /** Ligero giro: ninguna viga está perfectamente a escuadra. */
  yaw: number
}

/** Vigas de madera vistas, de norte a sur. Pequeñas diferencias entre ellas. */
export const BEAMS: BeamConfig[] = [
  { x: -2.75, width: 0.17, depth: 0.24, sag: 0.0, yaw: 0.004 },
  { x: -0.95, width: 0.18, depth: 0.23, sag: 0.012, yaw: -0.003 },
  { x: 0.85, width: 0.165, depth: 0.25, sag: 0.004, yaw: 0.002 },
  { x: 2.7, width: 0.175, depth: 0.235, sag: 0.015, yaw: -0.005 },
]

/**
 * Estaciones con su .glb ya en /public/models. El resto muestra el volumen
 * provisional. `rotationY` corrige la orientación del modelo si su frente no
 * mira a +Z.
 */
export interface StationModelConfig {
  /** .glb a usar si no es `station.modelPath`. */
  src?: string
  rotationY?: number
  /** Piezas adicionales encima del mueble, en coordenadas locales de la estación. */
  extras?: { src: string; position: [number, number, number]; rotationY?: number; scale?: number }[]
}

export const STATION_MODELS: Partial<Record<StationId, StationModelConfig>> = {
  videobook: {},
  bio: {},
  arcade: {},
  // Mesilla de Poly Haven + teléfono rotary de Meshy encima (tablero a 0,616 m).
  contact: {
    src: '/models/nightstand.glb',
    // Escala 1,6: 38 cm de ancho, más presente sobre la mesilla.
    extras: [{ src: '/models/phone.glb', position: [0.01, 0.616, 0.03], rotationY: 0.18, scale: 1.6 }],
  },
}

export interface DecorConfig {
  src: string
  /** x, y (altura de la base), z */
  position: [number, number, number]
  rotationY: number
  /** Escala por eje, para adaptar una pieza al hueco (la colisión se escala igual). */
  scale?: [number, number, number]
  /** Caja invisible de colisión, en unidades del modelo (sólo muebles grandes). */
  collider?: { size: [number, number, number]; offset: [number, number, number] }
}

/**
 * Mobiliario decorativo (Poly Haven, CC0). Origen de cada .glb en el centro de
 * su base y frente hacia +Z.
 */
export const DECOR: Record<string, DecorConfig> = {
  // Rincón de lectura en la esquina suroeste, girado hacia la sala.
  loungeChair: {
    src: '/models/decor/lounge-chair.glb',
    position: [-3.05, 0, 2.95],
    rotationY: 2.32,
    collider: { size: [0.95, 1.1, 1.1], offset: [0, 0.55, 0] },
  },
  // Silla del escritorio, algo retirada y girada: como si alguien acabase de levantarse.
  deskChair: {
    src: '/models/decor/desk-chair.glb',
    position: [2.68, 0, 0.42],
    rotationY: Math.PI / 2 - 0.28,
    collider: { size: [0.6, 1.0, 0.6], offset: [0, 0.5, 0] },
  },
  // Planta en la esquina de la ventana, bajo la luz.
  plant: {
    src: '/models/decor/plant.glb',
    position: [-3.48, 0, -3.55],
    rotationY: 0.6,
    collider: { size: [0.55, 0.8, 0.55], offset: [0, 0.4, 0] },
  },
  // Estrechada (1,37 → 0,93 m) y menos profunda para no estorbar a la cámara.
  bookshelf: {
    src: '/models/decor/bookshelf.glb',
    position: [0.35, 0, 3.748],
    rotationY: Math.PI,
    scale: [0.68, 1, 0.8],
    collider: { size: [1.37, 2.06, 0.58], offset: [0, 1.03, 0] },
  },
  // Libros en las baldas (a 0,38 / 0,65 / 0,95 / 1,25 / 1,65 m), sin llenarlas del todo.
  booksA: {
    src: '/models/decor/books.glb',
    position: [0.47, 0.65, 3.74],
    rotationY: Math.PI,
  },
  booksB: {
    src: '/models/decor/books.glb',
    position: [0.22, 1.25, 3.75],
    rotationY: Math.PI + 0.04,
  },
  booksC: {
    src: '/models/decor/books.glb',
    position: [0.26, 0.38, 3.73],
    rotationY: Math.PI - 0.05,
  },
  // En el suelo junto a la estantería.
  boombox: {
    src: '/models/decor/boombox.glb',
    position: [1.25, 0, 3.74],
    rotationY: Math.PI - 0.3,
    collider: { size: [0.72, 0.47, 0.2], offset: [0, 0.235, 0] },
  },
  // Sobre el escritorio de Bio (tablero a 0,79 m).
  vase: {
    src: '/models/decor/vase.glb',
    position: [3.6, 0.788, 1.32],
    rotationY: 0.4,
  },
}

/**
 * Escritorio de Bio, en coordenadas locales de la estación: +X a lo largo del
 * tablero, +Z hacia la sala. El tablero está a 0,788 m.
 */
export const DESK_SET = {
  topHeight: 0.788,
  // Guiones apilados (lift = altura sobre el tablero), algo descuadrados.
  scripts: [
    { x: 0.32, z: 0.14, thickness: 0.014, lift: 0, rotationY: 0.12 },
    { x: 0.33, z: 0.15, thickness: 0.011, lift: 0.014, rotationY: -0.09 },
    { x: 0.3, z: 0.13, thickness: 0.016, lift: 0.025, rotationY: 0.21 },
    // Uno aparte, más cerca del borde.
    { x: 0.62, z: 0.22, thickness: 0.012, lift: 0, rotationY: -0.35 },
  ],
  // Hojas sueltas con escenas, abiertas en abanico.
  pages: [
    { x: 0.02, z: 0.22, rotationY: 0.28 },
    { x: 0.1, z: 0.26, rotationY: -0.16 },
  ],
  pc: {
    src: '/models/pc.glb',
    x: -0.42,
    z: -0.1,
    rotationY: 0.1,
    /**
     * Cristal del monitor medido sobre el modelo (31 × 22 cm, abombado hasta
     * z = 0,089). La pantalla encendida se coloca justo delante.
     */
    screen: { center: [-0.15, 0.275, 0.092] as [number, number, number], width: 0.25 },
  },
} as const

/**
 * Rótulos de la recreativa (el texto original de Meshy se borró de la textura).
 * Coordenadas del modelo, antes de la escala de la estación; frente = +Z.
 */
export const ARCADE_SIGNS = [
  // Marquesina retroiluminada
  { text: 'VALIS', center: [0, 1.695, 0.272] as [number, number, number], size: [0.4, 0.12] as [number, number], glow: true },
  // Placa bajo la marquesina
  { text: 'ARCADE', center: [0, 1.497, 0.206] as [number, number, number], size: [0.38, 0.12] as [number, number], glow: false },
]

export const BASEBOARD = {
  height: 0.14,
  depth: 0.025,
} as const

export const LIGHT = {
  palette: {
    sun: '#ffb066',
    sky: '#ffc58a',
    beam: '#ffa95c',
    ambientSky: '#8d93ad',
    ambientGround: '#6b4630',
    coolFill: '#5b7fc4',
    background: '#0b0a09',
    wall: '#55584f',
    ceiling: '#a2988c',
    ceilingBeam: '#b49a80',
    rugBinding: '#2e221c',
    trim: '#1c1612',
    slat: '#b9a88e',
  },
  sun: {
    intensity: 6,
    shadowSoftness: 2.2,
    /** Ángulo sobre el horizonte: bajo = luz rasante. */
    elevation: 0.4,
    /** Desviación horizontal respecto al eje +X (hacia +Z). */
    azimuth: 0.28,
    distance: 14,
  },
  hemisphereIntensity: 1.9,
  bounceIntensity: 7,
  exposure: 1.15,
  coolFillIntensity: 4.5,
  beamOpacity: 0.055,
} as const

export const CAMERA = {
  fov: 55,
  near: 0.08,
  far: 40,
  distance: 2.7,
  shoulderOffset: 0.45,
  /** Altura del pivote respecto al centro de la cápsula. */
  pivotHeight: 0.6,
  initialYaw: 0, // 0 = mirando hacia -Z
  initialPitch: 0.12,
  minPitch: -0.45,
  maxPitch: 0.85,
  sensitivity: { mouse: 0.0042, touch: 0.006 },
  /** Radio libre alrededor de la cámara para que el near plane no corte paredes. */
  collisionRadius: 0.18,
  /** Por debajo de esta distancia el avatar se oculta para no tapar la vista. */
  hideAvatarDistance: 0.6,
  followDamping: 18,
  armReturnDamping: 4,
} as const

export const PLAYER = {
  /** [radio, longitud, segmentos tapa, segmentos radiales] */
  capsule: [0.3, 0.8, 4, 8] as [number, number, number, number],
  floatHeight: 0.2,
  walkSpeed: 1.8,
  runSpeed: 3.4,
  // Fuera de todos los triggerRadius de las estaciones.
  spawn: [0, 1.0, 1.4] as [number, number, number],
} as const

/** Avatar de Abelo (Meshy + rig Mixamo). Clips grabados en el sitio. */
export const AVATAR = {
  src: '/models/abelo.glb',
  clips: { idle: 'Idle_9', walk: 'Walking', run: 'Running', dance: 'FunnyDancing_01' },
  /**
   * Velocidad (m/s) a la que avanza cada clip a timeScale 1, medida a partir
   * de la zancada. La reproducción se escala a la velocidad real: sin patinar.
   */
  clipSpeed: { walk: 1.53, run: 2.7 },
  fade: 0.22,
} as const

/** Distancia del centro de la cápsula a los pies. */
export const PLAYER_FOOT_OFFSET =
  PLAYER.floatHeight + PLAYER.capsule[0] + PLAYER.capsule[1] / 2

export const INTERACTION = {
  /** Duración del travelling de cámara, en segundos. */
  travelDuration: 0.65,
  /** Margen extra para salir de un radio y evitar parpadeos en el borde. */
  triggerHysteresis: 0.12,
  /**
   * Con radios solapados, otra estación sólo releva a la actual si su
   * puntuación (distancia / radio) es al menos esto mejor. Evita alternar.
   */
  switchMargin: 0.15,
  /** A partir de este ancho (px) el overlay es split-screen; por debajo, hoja inferior. */
  splitBreakpoint: 768,
  /** Fracción de pantalla ocupada por el panel (debe coincidir con StationModal). */
  splitPanel: 0.5,
  sheetPanel: 0.62,
} as const

export type QualityProfile = 'mobile' | 'desktop'

export const PERFORMANCE: Record<
  QualityProfile,
  { dpr: [number, number]; shadowMapSize: number; antialias: boolean }
> = {
  mobile: { dpr: [1, 1.5], shadowMapSize: 1024, antialias: false },
  desktop: { dpr: [1, 2], shadowMapSize: 2048, antialias: true },
}
