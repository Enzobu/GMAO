import { useCallback, useEffect, useRef, useState } from "react"
import type { TouchEvent } from "react"
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist"
import type { PDFDocumentProxy } from "pdfjs-dist"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { ChevronLeft, ChevronRight, Minus, Plus, ScanLine } from "lucide-react"

import { Button } from "@/components/ui/button"

GlobalWorkerOptions.workerSrc = workerUrl

const MIN_ZOOM = 0.6
const MAX_ZOOM = 3

function limitZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 10) / 10))
}

export function PdfViewer({ url }: Readonly<{ url: string }>) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState("")
  const [zoom, setZoom] = useState(1)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageInput, setPageInput] = useState("1")
  const [viewportWidth, setViewportWidth] = useState(320)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(null)
  const assignScrollRef = useCallback((node: HTMLDivElement | null) => {
    scrollRef.current = node
    setScrollElement(node)
  }, [])
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    const task = getDocument({ url })

    task.promise.then((document) => {
      if (cancelled) {
        void document.destroy()
        return
      }
      setPdf(document)
    }).catch(() => {
      if (!cancelled) setError("Impossible de lire ce PDF. Le fichier est peut-être endommagé.")
    })

    return () => {
      cancelled = true
      void task.destroy()
    }
  }, [url])

  useEffect(() => {
    const element = scrollElement
    if (!element) return
    const observer = new ResizeObserver(() => {
      setViewportWidth(Math.max(200, element.clientWidth - 32))
    })
    observer.observe(element)
    setViewportWidth(Math.max(200, element.clientWidth - 32))
    return () => observer.disconnect()
  }, [scrollElement])

  function navigateTo(page: number) {
    if (!pdf) return
    const next = Math.min(pdf.numPages, Math.max(1, Math.trunc(page)))
    setCurrentPage(next)
    setPageInput(String(next))
    scrollRef.current?.querySelector<HTMLElement>(`[data-pdf-page="${next}"]`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    })
  }

  function updateVisiblePage() {
    const container = scrollRef.current
    if (!container || !pdf) return
    const top = container.getBoundingClientRect().top + 36
    let best = 1
    let distance = Number.POSITIVE_INFINITY
    container.querySelectorAll<HTMLElement>("[data-pdf-page]").forEach((page) => {
      const offset = Math.abs(page.getBoundingClientRect().top - top)
      if (offset < distance) {
        distance = offset
        best = Number(page.dataset.pdfPage)
      }
    })
    if (best !== currentPage) {
      setCurrentPage(best)
      setPageInput(String(best))
    }
  }

  function commitPageInput() {
    const requested = Number(pageInput)
    if (Number.isFinite(requested) && requested >= 1) navigateTo(requested)
    else setPageInput(String(currentPage))
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 2) return
    pinchRef.current = {
      distance: Math.hypot(
        event.touches[0].clientX - event.touches[1].clientX,
        event.touches[0].clientY - event.touches[1].clientY,
      ),
      zoom,
    }
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 2 || !pinchRef.current) return
    const distance = Math.hypot(
      event.touches[0].clientX - event.touches[1].clientX,
      event.touches[0].clientY - event.touches[1].clientY,
    )
    setZoom(limitZoom(pinchRef.current.zoom * distance / pinchRef.current.distance))
  }

  if (error) {
    return <div role="alert" className="flex flex-1 items-center justify-center p-6 text-center text-destructive">{error}</div>
  }

  if (!pdf) {
    return <div role="status" className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Chargement du PDF…</div>
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-center gap-2 border-b bg-background p-2" role="toolbar" aria-label="Outils du lecteur PDF">
        <Button type="button" size="icon-sm" variant="outline" aria-label="Page précédente" disabled={currentPage <= 1} onClick={() => navigateTo(currentPage - 1)}>
          <ChevronLeft />
        </Button>
        <label className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="sr-only">Numéro de page</span>
          <input
            type="number"
            min={1}
            max={pdf.numPages}
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            onBlur={commitPageInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                commitPageInput()
                event.currentTarget.blur()
              }
            }}
            className="h-8 w-12 rounded-md border bg-background text-center text-foreground"
            aria-label="Aller à la page"
          />
          / {pdf.numPages}
        </label>
        <Button type="button" size="icon-sm" variant="outline" aria-label="Page suivante" disabled={currentPage >= pdf.numPages} onClick={() => navigateTo(currentPage + 1)}>
          <ChevronRight />
        </Button>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        <Button type="button" size="icon-sm" variant="outline" aria-label="Réduire le zoom" disabled={zoom <= MIN_ZOOM} onClick={() => setZoom((current) => limitZoom(current - 0.2))}>
          <Minus />
        </Button>
        <span className="min-w-10 text-center text-xs tabular-nums">{Math.round(zoom * 100)} %</span>
        <Button type="button" size="icon-sm" variant="outline" aria-label="Augmenter le zoom" disabled={zoom >= MAX_ZOOM} onClick={() => setZoom((current) => limitZoom(current + 0.2))}>
          <Plus />
        </Button>
        <Button type="button" size="icon-sm" variant="outline" aria-label="Ajuster à la largeur" title="Ajuster à la largeur" onClick={() => setZoom(1)}>
          <ScanLine />
        </Button>
      </div>
      <div
        ref={assignScrollRef}
        onScroll={updateVisiblePage}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => { pinchRef.current = null }}
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted/50 p-4 touch-pan-x touch-pan-y"
        aria-label="Pages du document PDF"
      >
        <div className="mx-auto flex w-max min-w-full flex-col items-center gap-4">
          {Array.from({ length: pdf.numPages }, (_, index) => (
            <PdfPage
              key={index + 1}
              pdf={pdf}
              number={index + 1}
              width={viewportWidth * zoom}
              root={scrollElement}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function PdfPage({ pdf, number, width, root }: Readonly<{
  pdf: PDFDocumentProxy
  number: number
  width: number
  root: HTMLDivElement | null
}>) {
  const holderRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isNear, setIsNear] = useState(false)
  const [ratio, setRatio] = useState(1.414)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const element = holderRef.current
    if (!element || !root) return
    const observer = new IntersectionObserver(
      (entries) => setIsNear(entries[0].isIntersecting),
      { root, rootMargin: "600px 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [root])

  useEffect(() => {
    if (!isNear) return
    let active = true
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | null = null

    async function renderPage() {
      try {
        const page = await pdf.getPage(number)
        if (!active) return
        const base = page.getViewport({ scale: 1 })
        setRatio(base.height / base.width)
        const viewport = page.getViewport({ scale: width / base.width })
        const canvas = canvasRef.current
        if (!canvas) return
        const context = canvas.getContext("2d")
        if (!context) throw new Error("Canvas unavailable")
        const density = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.floor(viewport.width * density)
        canvas.height = Math.floor(viewport.height * density)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`
        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: [density, 0, 0, density, 0, 0],
        })
        await renderTask.promise
        if (active) setFailed(false)
      } catch (error) {
        if (active && !(error instanceof Error && error.name === "RenderingCancelledException")) {
          setFailed(true)
        }
      }
    }
    void renderPage()
    return () => {
      active = false
      renderTask?.cancel()
      if (canvasRef.current) {
        canvasRef.current.width = 0
        canvasRef.current.height = 0
      }
    }
  }, [pdf, number, width, isNear])

  return (
    <div
      ref={holderRef}
      data-pdf-page={number}
      className="relative shrink-0 scroll-mt-4 bg-white shadow-sm"
      style={{ width, minHeight: width * ratio }}
      aria-label={`Page ${number}`}
    >
      {isNear && !failed && <canvas ref={canvasRef} className="block" aria-label={`Contenu de la page ${number}`} role="img" />}
      {failed && <div role="alert" className="p-5 text-sm text-red-700">Impossible d’afficher la page {number}.</div>}
      <span className="absolute right-2 bottom-2 rounded bg-black/60 px-2 py-1 text-xs text-white">{number}</span>
    </div>
  )
}
