## 1. Visión y Dirección de Arte
- **Concepto:** Portfolio web 3D exploratorio en tercera persona para el actor **Abelo Valis**, reinterpretando los módulos clásicos de `abelovalis.net` como estaciones físicas interactivas dentro de una habitación cinematográfica.
- **Referentes Estéticos:** Cine independiente de **A24** y estudios creativos de Awwwards (`abelovalis.net`). Atmósfera íntima, sofisticada y ligeramente nocturna/atardecer: haces de luz cálida entrando por persianas venecianas, contraste suave y el resplandor azulado de una tele CRT encendida.
- **Regla Anti-Plantilla (UI/UX):** Prohibido usar estética genérica de Tailwind (tarjetas redondeadas con sombras suaves, gradientes estándar o botones tipo SaaS). Toda interfaz superpuesta debe tener diseño editorial afilado: tipografía limpia, bordes finos (`1px`), márgenes amplios, paleta sobria y transiciones sutiles.

## 2. Stack Técnico Obligatorio
- **Core 3D:** React Three Fiber (`@react-three/fiber`), `@react-three/drei` y `three` con soporte para `WebGPURenderer` (con *fallback* automático a WebGL2) y **TSL (Three.js Shading Language)** para *shaders* personalizados.
- **Controlador y Cámara:** **`bvhecctrl`** (`three-mesh-bvh`) para movimiento en tercera persona, cámara detrás del hombro con *spring-arm* anticolisión, controles táctiles en móvil y estados de animación. **NO instalar motores de físicas pesados como Rapier o Cannon.**
- **Estado Global:** `zustand` (estación activa, modo de cámara enfocada, estado de modales/overlays, silenciado de audio y perfil de calidad móvil/escritorio).
- **Estilos:** Tailwind CSS.
- **Audio Diegético:** Web Audio API o `howler` para efectos sutiles vinculados a acciones (pasos sobre madera, encendido/estática de TV CRT, teclas de recreativa, timbre de teléfono rotary) con botón global de *mute*.

## 3. Arquitectura 3D Híbrida (Regla Crítica)
- **Cascarón Arquitectónico en R3F:** Paredes, suelo de tablones de madera, rodapiés, techo y ventanal con persianas venecianas se construyen con geometría limpia de Three.js y texturas PBR reales (Polyhaven/AmbientCG). Las dimensiones de la sala deben centralizarse en `src/config/roomConfig.ts` (ej. `8m x 8m`) para ajustar fácilmente el margen de cámara.
- **Prohibido Modelar Muebles con Primitivas:** Nunca construyas muebles ni objetos complejos juntando `BoxGeometry` o `CylinderGeometry`. Todos los muebles y *props* deben cargarse como archivos `.glb` optimizados desde `/public/models/`.
- **Estaciones Interactivas (`src/config/stations.ts`):** Cada módulo del portfolio es un objeto `.glb` independiente (`10k–15k` triángulos máx.) configurado declarativamente con posición, rotación, radio de proximidad y ángulo de cámara de inspección:
  1. **TV CRT (`tv-crt.glb`):** *Videobook / Acting Reel* (pantalla con *shader* TSL de líneas CRT + reproducción de vídeo y zoom cinematográfico).
  2. **Máquina Recreativa (`arcade.glb`):** *Minijuegos / Experimentos* (vista interactiva estilo retro/OS dentro de la pantalla).
  3. **Escritorio de Madera y Guiones (`desk.glb`):** *Bio, CV y Filmografía* (despliegue editorial limpio).
  4. **Teléfono Rotary Rojo (`phone.glb`):** *Contacto, Representación y Booking*.
  5. **Pósters y Polaroids en Pared:** *Headshots y Galería Fotográfica*.
- **Separación Visual vs. Colisión:** El colisionador estático (`StaticCollider` de `bvhecctrl`) debe envolver únicamente el suelo, las paredes exteriores y cajas invisibles simples alrededor de los muebles grandes. Nunca uses mallas complejas de *props* pequeños como colisionadores para evitar que el personaje se atasque.

## 4. Mecánicas Estilo GTA y UX
- **Cámara *Over-the-Shoulder*:** Seguimiento suave detrás del hombro de Abelo con *spring-arm* que se acerca automáticamente si detecta una pared detrás, evitando recortes en interiores.
- **Mini-Radar / HUD de Estaciones:** Indicador minimalista en una esquina que muestra la dirección de las estaciones respecto al jugador y funciona también como acceso directo táctil (*tap-to-focus*) en dispositivos móviles.
- **Interacción y *Travelling*:** Al entrar en el radio de una estación, mostrar un indicador contextual sutil (`[E]` en escritorio / botón táctil en móvil). Al activar, realizar un *travelling* suave de cámara hacia el objeto antes de abrir el contenido.

## 5. Presupuesto de Rendimiento (60 FPS en Móvil)
- **Objetivo estricto:** 60 FPS estables en iOS Safari y Android Chrome.
- **Presupuesto de Geometría:** Máximo **80.000 triángulos totales** en toda la escena (avatar de Abelo entre `15k–25k` triángulos; cada *prop* de estación entre `10k–15k` triángulos).
- **Peso de Assets:** Máximo **15 MB totales** de descarga inicial. Todos los `.glb` deben usar compresión Draco o Meshopt y texturas comprimidas (WebP/KTX2) a resolución máxima `1024x1024` (`512x512` para *props* secundarios).
- **Escalado Adaptativo:** Limitar `dpr={[1, 1.5]}` en móvil y `[1, 2]` en escritorio. Desactivar o simplificar pases pesados de *post-processing* en pantallas táctiles.

## 6. Reglas para Meshy.ai MCP (Protección de Créditos)
- **Confirmación Obligatoria de Gasto:** **NUNCA** ejecutes una tarea nueva de generación 3D ni de re-texturizado en Meshy MCP sin pedir confirmación explícita al usuario antes, ya que consumen créditos.
- **Operaciones Gratuitas (`0 créditos`):** Puedes ejecutar libremente *Remesh* (para reducir modelos a `15k` triángulos), *Auto-Rigging* y asignación de animaciones básicas.
- **Descarga Inmediata:** Las URLs devueltas por Meshy MCP caducan rápido. Siempre que se genere o procese un asset, descárgalo inmediatamente dentro de `/public/models/` con un nombre semántico claro (ej. `/public/models/abelo.glb`, `/public/models/tv-crt.glb`).

## 7. Estructura de Carpetas y Flujo de Trabajo
```text
src/
├── config/
│   ├── roomConfig.ts      # Dimensiones de la sala, luces y calidad móvil
│   └── stations.ts        # Coordenadas, cámaras y metadatos de cada estación
├── scene/
│   ├── Experience.tsx     # Canvas R3F, luces, entorno y gestión DPR
│   ├── RoomShell.tsx      # Paredes, suelo PBR, ventana y persianas
│   ├── Player.tsx         # Avatar de Abelo + bvhecctrl + animaciones
│   └── Stations.tsx       # Carga de .glb interactivos y triggers de proximidad
├── shaders/
│   └── crtShader.ts       # Material TSL para la pantalla de la TV CRT
├── store/
│   └── usePortfolioStore.ts # Estado global en Zustand
└── components/ui/
    ├── HudRadar.tsx       # Mini-radar estilo GTA + acceso rápido móvil
    └── StationModal.tsx   # Overlays editoriales para Reel, Bio, Games y Contacto