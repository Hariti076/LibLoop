import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Button, Input } from '@/components/ui'
import { Camera, ImageUp, Keyboard } from 'lucide-react'

type Props = {
  onScan: (value: string) => void
  onManual?: (accessionOrUid: string) => void
}

export function QrScanner({ onScan, onManual }: Props) {
  const [mode, setMode] = useState<'camera' | 'upload' | 'manual'>('camera')
  const [error, setError] = useState<string | null>(null)
  const [manual, setManual] = useState('')
  const [scanning, setScanning] = useState(false)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const boxId = 'libloop-qr-reader'

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => undefined)
      scannerRef.current?.clear()
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function start() {
      if (mode !== 'camera') {
        if (scannerRef.current) {
          try {
            await scannerRef.current.stop()
            scannerRef.current.clear()
          } catch {
            /* noop */
          }
          scannerRef.current = null
        }
        setScanning(false)
        return
      }
      setError(null)
      try {
        const scanner = new Html5Qrcode(boxId)
        scannerRef.current = scanner
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 8, qrbox: { width: 240, height: 240 } },
          (decoded) => {
            if (cancelled) return
            onScan(decoded)
          },
          () => undefined,
        )
        if (!cancelled) setScanning(true)
      } catch (e) {
        setScanning(false)
        setError(
          'Camera permission denied or unavailable. Use image upload or enter accession / copy ID manually.',
        )
        setMode('manual')
      }
    }
    start()
    return () => {
      cancelled = true
    }
  }, [mode, onScan])

  async function onFile(file: File) {
    setError(null)
    try {
      const scanner = new Html5Qrcode(boxId + '-file')
      const result = await scanner.scanFile(file, true)
      onScan(result)
    } catch {
      setError('Could not decode QR from image. Try another image or enter accession manually.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={mode === 'camera' ? 'primary' : 'outline'} size="sm" onClick={() => setMode('camera')}>
          <Camera size={16} /> Camera
        </Button>
        <Button type="button" variant={mode === 'upload' ? 'primary' : 'outline'} size="sm" onClick={() => setMode('upload')}>
          <ImageUp size={16} /> Upload
        </Button>
        <Button type="button" variant={mode === 'manual' ? 'primary' : 'outline'} size="sm" onClick={() => setMode('manual')}>
          <Keyboard size={16} /> Manual
        </Button>
      </div>

      {error && <div className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-sm">{error}</div>}

      <div className={mode === 'camera' ? 'relative overflow-hidden rounded-2xl border border-[var(--border)]' : 'hidden'}>
        <div id={boxId} />
        {mode === 'camera' && scanning && (
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-8 rounded-xl border border-gold/50" />
            <div className="absolute inset-x-10 top-0 h-0.5 scan-beam" />
          </div>
        )}
      </div>
      <div id={boxId + '-file'} className="hidden" />

      {mode === 'camera' && scanning && <p className="text-sm text-muted">Point the camera at a LibLoop book QR label.</p>}

      {mode === 'upload' && (
        <Input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
          }}
        />
      )}

      {mode === 'manual' && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!manual.trim()) return
            onManual?.(manual.trim())
            onScan(manual.trim())
          }}
        >
          <Input
            placeholder="Copy UID or accession (e.g. ACC-10001)"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
          <Button type="submit">Lookup</Button>
        </form>
      )}
    </div>
  )
}
