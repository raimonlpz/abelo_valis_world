import { KeyboardControls, type KeyboardControlsEntry } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useLayoutEffect, useRef } from 'react'
import type { DirectionalLight } from 'three'
import { CAMERA, LIGHT, PERFORMANCE, ROOM, WINDOW } from '../config/roomConfig.ts'
import { usePortfolioStore } from '../store/usePortfolioStore.ts'
import { Decor } from './Decor.tsx'
import { SCENE_LAYER_ID } from './layers.ts'
import { Posters } from './Posters.tsx'
import { Player } from './Player.tsx'
import { RoomShell } from './RoomShell.tsx'
import { Rug } from './Rug.tsx'
import { Stations } from './Stations.tsx'
import { getSunDirection } from './sun.ts'

const KEY_MAP: KeyboardControlsEntry[] = [
  { name: 'forward', keys: ['KeyW', 'ArrowUp'] },
  { name: 'backward', keys: ['KeyS', 'ArrowDown'] },
  { name: 'leftward', keys: ['KeyA', 'ArrowLeft'] },
  { name: 'rightward', keys: ['KeyD', 'ArrowRight'] },
  { name: 'run', keys: ['ShiftLeft', 'ShiftRight'] },
  { name: 'jump', keys: ['Space'] },
]

const sunPosition = getSunDirection()
  .multiplyScalar(LIGHT.sun.distance)
  .add({ x: 0, y: ROOM.height / 3, z: 0 })

function Lighting({ shadowMapSize }: { shadowMapSize: number }) {
  const sun = useRef<DirectionalLight>(null)

  useLayoutEffect(() => {
    sun.current?.target.position.set(0, ROOM.height / 3, 0)
    sun.current?.target.updateMatrixWorld()
  }, [])

  const extent = Math.max(ROOM.width, ROOM.depth) * 0.72

  return (
    <>
      <hemisphereLight
        args={[LIGHT.palette.ambientSky, LIGHT.palette.ambientGround, LIGHT.hemisphereIntensity]}
      />
      <directionalLight
        ref={sun}
        position={sunPosition}
        color={LIGHT.palette.sun}
        intensity={LIGHT.sun.intensity}
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-radius={LIGHT.sun.shadowSoftness}
        shadow-bias={-0.0002}
        shadow-normalBias={0.012}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={4}
        shadow-camera-far={LIGHT.sun.distance + 10}
      />
      {/* Rebote cálido junto a la ventana y contraluz frío en la esquina opuesta. */}
      <pointLight
        position={[-ROOM.width / 4, 1.1, WINDOW.centerZ]}
        color={LIGHT.palette.sun}
        intensity={LIGHT.bounceIntensity}
      />
      <pointLight
        position={[ROOM.width / 2 - 0.8, 1.8, -ROOM.depth / 2 + 0.8]}
        color={LIGHT.palette.coolFill}
        intensity={LIGHT.coolFillIntensity}
      />
    </>
  )
}

export function Experience() {
  const quality = usePortfolioStore((s) => s.quality)
  const settings = PERFORMANCE[quality]

  return (
    <KeyboardControls map={KEY_MAP}>
      {/* Contenedor de la escena: aquí se escucha el arrastre para mirar. */}
      <div id={SCENE_LAYER_ID} className="absolute inset-0 isolate touch-none">
      <Canvas
        shadows="percentage"
        dpr={settings.dpr}
        gl={{
          antialias: settings.antialias,
          powerPreference: 'high-performance',
          toneMappingExposure: LIGHT.exposure,
        }}
        camera={{ fov: CAMERA.fov, near: CAMERA.near, far: CAMERA.far }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <color attach="background" args={[LIGHT.palette.background]} />
        <Lighting shadowMapSize={settings.shadowMapSize} />
        <Suspense fallback={null}>
          <RoomShell />
          <Posters />
          <Rug />
          <Decor />
          <Stations />
          <Player />
        </Suspense>
      </Canvas>
      </div>
    </KeyboardControls>
  )
}
