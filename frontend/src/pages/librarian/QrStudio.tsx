import { useEffect, useMemo, useRef, useState } from 'react'
import api, { type BookCopy, errMsg } from '@/lib/api'
import { Button, Card, EmptyState, Input, PageHeader, StatusBadge, toast } from '@/components/ui'

export default function QrStudio() {
  const [copies, setCopies] = useState<BookCopy[]>([])
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<BookCopy | null>(null)
  const [importResult, setImportResult] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const printRef = useRef<HTMLDivElement>(null)

  async function load(query?: string) {
    const { data } = await api.get<BookCopy[]>('/copies', { params: { q: query || undefined } })
    setCopies(data)
    if (data[0] && !selected) setSelected(data[0])
  }

  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [])

  const sheet = useMemo(() => copies.slice(0, 24), [copies])

  async function onImport(file: File) {
    const fd = new FormData()
    fd.append('file', file)
    try {
      const { data } = await api.post('/copies/import', fd)
      setImportResult(`Rows ${data.total_rows}: created ${data.created_copies} copies, ${data.created_books} books, skipped ${data.skipped}. ${data.errors?.slice(0, 3).join(' | ') || ''}`)
      toast('Import completed', 'success')
      load()
    } catch (e) { toast(errMsg(e), 'error') }
  }

  function printSheet() {
    const w = window.open('', '_blank')
    if (!w || !printRef.current) return
    w.document.write(`<html><head><title>LibLoop QR Labels</title><style>
      body{font-family:sans-serif;padding:16px} .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
      .label{border:1px solid #ccc;padding:10px;text-align:center;page-break-inside:avoid}
      img{width:120px;height:120px} h1{font-size:18px}
    </style></head><body>${printRef.current.innerHTML}</body></html>`)
    w.document.close()
    w.focus()
    w.print()
  }

  return (
    <div>
      <PageHeader
        title="QR Studio"
        subtitle="Generate, preview, print, and bulk-import scannable copy identities"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={async () => {
              const r = await api.get('/copies/export/template.csv', { responseType: 'blob' })
              const url = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = url; a.download = 'libloop_import_template.csv'; a.click()
            }}>CSV template</Button>
            <Button variant="outline" onClick={async () => {
              const r = await api.get('/copies/export/template.xlsx', { responseType: 'blob' })
              const url = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = url; a.download = 'libloop_import_template.xlsx'; a.click()
            }}>XLSX template</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>Import CSV/XLSX</Button>
            <Button onClick={printSheet}>Print A4 sheet</Button>
            <input ref={fileRef} type="file" accept=".csv,.xlsx" className="hidden" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          </div>
        }
      />
      {importResult && <div className="mb-4 rounded-lg border border-emerald/30 bg-emerald/10 p-3 text-sm">{importResult}</div>}
      <div className="mb-4 flex gap-2">
        <Input placeholder="Search accession or copy UID" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button variant="outline" onClick={() => load(q)}>Search</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="overflow-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-black/[0.02]">
              <tr>
                <th className="p-3">Accession</th>
                <th className="p-3">Title</th>
                <th className="p-3">Copy UID</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {copies.map((c) => (
                <tr key={c.id} className="cursor-pointer border-b border-[var(--border)] hover:bg-forest/5" onClick={() => setSelected(c)}>
                  <td className="p-3 font-medium">{c.accession_number}</td>
                  <td className="p-3">{c.book_title}</td>
                  <td className="p-3 font-mono text-xs">{c.copy_uid}</td>
                  <td className="p-3"><StatusBadge status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!copies.length && <div className="p-6"><EmptyState title="No copies" /></div>}
        </Card>
        <Card>
          {selected ? (
            <div className="space-y-3 text-center">
              <img
                src={`/api/copies/${selected.id}/qr.png`}
                alt={selected.copy_uid}
                className="mx-auto h-48 w-48 rounded-lg border border-[var(--border)] bg-white p-2"
              />
              <div className="font-display text-xl">{selected.book_title}</div>
              <div className="text-sm text-muted">{selected.accession_number}</div>
              <div className="font-mono text-xs">{selected.copy_uid}</div>
              <div className="text-xs break-all text-muted">{selected.qr_payload}</div>
              <div className="flex flex-col gap-2">
                <a href={`/api/copies/${selected.id}/qr.png`} download={`${selected.copy_uid}.png`}>
                  <Button className="w-full" variant="outline">Download PNG</Button>
                </a>
                <Button className="w-full" onClick={async () => {
                  await api.get(`/copies/${selected.id}/qr-reprint`)
                  toast('QR reprinted (identity unchanged)', 'success')
                  const img = document.querySelector(`img[alt="${selected.copy_uid}"]`) as HTMLImageElement | null
                  if (img) img.src = `/api/copies/${selected.id}/qr.png?t=${Date.now()}`
                }}>Reprint QR</Button>
              </div>
            </div>
          ) : <EmptyState title="Select a copy" />}
        </Card>
      </div>

      <div ref={printRef} className="hidden">
        <h1>LibLoop · PVPSIT Central Library · QR Label Sheet</h1>
        <div className="grid">
          {sheet.map((c) => (
            <div className="label" key={c.id}>
              <img src={`/api/copies/${c.id}/qr.png`} />
              <div><strong>{c.accession_number}</strong></div>
              <div style={{ fontSize: 11 }}>{c.book_title}</div>
              <div style={{ fontSize: 10 }}>{c.copy_uid}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
