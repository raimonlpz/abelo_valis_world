import { usePortfolioStore } from '../../store/usePortfolioStore.ts'
import { FpsMeter } from './FpsMeter.tsx'
import { HudRadar } from './HudRadar.tsx'
import { InteractionPrompt } from './InteractionPrompt.tsx'
import { StationModal } from './StationModal.tsx'
import { TouchControls } from './TouchControls.tsx'
import { useInteractionKeys } from './useInteractionKeys.ts'

export function Hud() {
  const isTouch = usePortfolioStore((s) => s.isTouch)
  const exploring = usePortfolioStore((s) => s.cameraMode === 'follow')
  useInteractionKeys()

  return (
    <>
      {exploring && (
        <>
          <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-6 pt-[calc(env(safe-area-inset-top,0px)+1.5rem)]">
            <div className="flex flex-col items-start gap-3">
              <h1 className="font-serif text-2xl leading-none">Abelo Valis</h1>
              <FpsMeter />
            </div>
            <HudRadar />
          </header>

          <InteractionPrompt />

          {isTouch ? (
            // Al desmontarse, joystick y botón sueltan sus entradas.
            <TouchControls />
          ) : (
            <p className="pointer-events-none absolute bottom-6 left-6 border-t border-bone/25 pt-2 text-[10px] tracking-[0.2em] text-bone/60 uppercase">
              WASD mover · Shift correr · Espacio saltar · Arrastrar para mirar · E interactuar · B bailar
            </p>
          )}
        </>
      )}
      <StationModal />
    </>
  )
}
