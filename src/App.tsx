import { Hud } from './components/ui/Hud.tsx'
import { Experience } from './scene/Experience.tsx'

export default function App() {
  return (
    <main className="relative h-dvh w-full">
      <Experience />
      <Hud />
    </main>
  )
}
