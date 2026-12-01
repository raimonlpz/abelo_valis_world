import { Joystick, useJoystickStore, VirtualButton } from 'bvhecctrl'
import { usePortfolioStore } from '../../store/usePortfolioStore.ts'

const safe = (side: 'left' | 'right' | 'bottom', px: number) =>
  `calc(env(safe-area-inset-${side}, 0px) + ${px}px)`

const hairline = '1px solid rgba(233, 226, 213, 0.4)'

export function TouchControls() {
  const isDancing = usePortfolioStore((s) => s.isDancing)
  const toggleDance = usePortfolioStore((s) => s.toggleDance)

  return (
    // La librería no atiende pointercancel: sin esto el avatar podría quedarse andando.
    <div onPointerCancel={() => useJoystickStore.getState().resetJoystick()}>
      <Joystick
        joystickWrapperStyle={{ left: safe('left', 24), bottom: safe('bottom', 24), width: 120, height: 120 }}
        joystickBaseStyle={{ background: 'rgba(11, 10, 9, 0.35)', border: hairline }}
        joystickKnobStyle={{ background: 'rgba(233, 226, 213, 0.85)', boxShadow: 'none' }}
      />
      <VirtualButton
        id="run"
        label="RUN"
        buttonWrapperStyle={{
          right: safe('right', 32),
          bottom: safe('bottom', 44),
          width: 64,
          height: 64,
          background: 'rgba(11, 10, 9, 0.35)',
          border: hairline,
        }}
        buttonCapStyle={{
          background: 'transparent',
          color: '#e9e2d5',
          fontFamily: 'inherit',
          fontSize: 10,
          fontWeight: 500,
          letterSpacing: '0.2em',
        }}
      />
      <button
        type="button"
        aria-pressed={isDancing}
        onClick={toggleDance}
        className={`fixed size-12 cursor-pointer rounded-full border border-bone/40 text-[8px] font-medium tracking-[0.2em] transition-colors ${
          isDancing ? 'bg-bone text-ink' : 'bg-ink/35 text-bone'
        }`}
        style={{ right: safe('right', 112), bottom: safe('bottom', 52) }}
      >
        BAILAR
      </button>
    </div>
  )
}
