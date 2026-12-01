import { useEffect } from 'react'
import { usePortfolioStore } from '../../store/usePortfolioStore.ts'

/** E activa la estación cercana; Escape la cierra; B baila. */
export function useInteractionKeys() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const { cameraMode, nearbyStation, openStation, closeStation, toggleDance } =
        usePortfolioStore.getState()
      if (e.code === 'Escape') closeStation()
      else if (e.code === 'KeyB') toggleDance()
      else if (e.code === 'KeyE' && cameraMode === 'follow' && nearbyStation) {
        openStation(nearbyStation)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
