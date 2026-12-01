import { useEffect, useState } from 'react'

export type AssetStatus = 'checking' | 'ready' | 'missing'

/**
 * Comprueba que un fichero local existe. El servidor SPA responde 200 con el
 * index.html a rutas inexistentes, así que no basta con mirar el estado HTTP.
 */
export function useAsset(url: string): AssetStatus {
  const [result, setResult] = useState<{ url: string; status: AssetStatus } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        const isHtml = response.headers.get('content-type')?.includes('text/html')
        const isAppShell = isHtml && (await response.text()).includes('<div id="root">')
        setResult({ url, status: response.ok && !isAppShell ? 'ready' : 'missing' })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ url, status: 'missing' })
      })
    return () => controller.abort()
  }, [url])

  return result?.url === url ? result.status : 'checking'
}
