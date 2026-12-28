import { Quip } from "@/components/quip"
import { useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { AxiosError } from "axios"
import {
  Download,
  Eye,
  X,
  FileText,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react"

import {
  createParentDocument,
  deleteParentDocument,
  getParentDocumentBlob,
  getParentDocuments,
  type DocumentParent,
  updateParentDocument,
} from "@/api/documents"
import {
  documentDisplayName,
  FILE_TOO_LARGE_MESSAGE,
  MAX_DOCUMENT_SIZE,
  PDF_COMPRESSOR_URL,
  requiresDocumentSizeConfirmation,
} from "@/lib/form-documents"
import { LargeDocumentWarningDialog } from "@/components/large-document-warning-dialog"
import { LabelText } from "@/components/page-primitives"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { PdfViewer } from "@/components/pdf-viewer"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import type { AppDocument } from "@/types/document"

type DocumentFormState = {
  name: string
  description: string
  file: File | null
}

const emptyForm: DocumentFormState = {
  name: "",
  description: "",
  file: null,
}

const DESTRUCTIVE_MESSAGE_CLASS =
  "rounded-lg border border-destructive/30 bg-destructive-soft p-3 " +
  "text-sm text-destructive"

export function DocumentsPanel({
  canDelete,
  canManage = true,
  parent,
  emptyLabel = "Aucun document disponible.",
  hideTitle = false,
}: Readonly<{
  canDelete: boolean
  canManage?: boolean
  parent: DocumentParent
  emptyLabel?: string
  // The page already shows a "Documents" section title above the card.
  hideTitle?: boolean
}>) {
  const [documents, setDocuments] = useState<AppDocument[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [form, setForm] = useState<DocumentFormState>(emptyForm)
  const [formError, setFormError] = useState("")
  const [editingDocument, setEditingDocument] =
    useState<AppDocument | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [documentToDelete, setDocumentToDelete] =
    useState<AppDocument | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [previewDocument, setPreviewDocument] =
    useState<AppDocument | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const parentType = parent.type
  const parentId = parent.id

  useEffect(() => {
    let ignore = false

    async function loadDocuments() {
      try {
        setError("")
        const data = await getParentDocuments({
          type: parentType,
          id: parentId,
        })

        if (!ignore) {
          setDocuments(data)
        }
      } catch {
        if (!ignore) {
          setError("Impossible de charger les documents.")
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    void loadDocuments()

    return () => {
      ignore = true
    }
  }, [parentType, parentId])

  useEffect(() => () => revokePreviewUrl(previewUrl), [previewUrl])

  function openCreateForm() {
    setEditingDocument(null)
    setForm(emptyForm)
    setFormError("")
    setIsFormOpen(true)
  }

  function openEditForm(document: AppDocument) {
    setEditingDocument(document)
    setForm({
      name: document.name,
      description: document.description ?? "",
      file: null,
    })
    setFormError("")
    setIsFormOpen(true)
  }

  async function submitForm(event: FormEvent) {
    event.preventDefault()
    setError("")
    setFormError("")

    const name = form.name.trim()
    if (!name) {
      setFormError("Le nom du document est obligatoire.")
      return
    }

    if (!editingDocument && form.file === null) {
      setFormError("Le fichier est obligatoire.")
      return
    }

    if (!editingDocument && form.file && form.file.size > MAX_DOCUMENT_SIZE) {
      setFormError(FILE_TOO_LARGE_MESSAGE)
      return
    }

    setIsSaving(true)

    try {
      const description = form.description.trim() || null
      const savedDocument = editingDocument
        ? await updateDocument(parent, editingDocument.publicId, {
            name,
            description,
          })
        : await createDocument(parent, {
            name,
            description,
            file: form.file as File,
          })

      setDocuments((current) => {
        if (editingDocument) {
          return current.map((document) =>
            document.publicId === savedDocument.publicId
              ? savedDocument
              : document,
          )
        }

        return [savedDocument, ...current]
      })
      setIsFormOpen(false)
      setForm(emptyForm)
      setEditingDocument(null)
    } catch (error_) {
      setFormError(
        errorMessage(
          error_,
          editingDocument
            ? "Impossible de modifier ce document."
            : "Impossible d’ajouter ce document.",
        ),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function confirmDelete() {
    if (!documentToDelete) {
      return
    }

    setIsDeleting(true)
    setError("")

    try {
      await deleteDocument(parent, documentToDelete.publicId)
      setDocuments((current) =>
        current.filter(
          (document) => document.publicId !== documentToDelete.publicId,
        ),
      )
      setDocumentToDelete(null)
    } catch {
      setError("Impossible d’archiver ce document.")
    } finally {
      setIsDeleting(false)
    }
  }

  async function openPreview(document: AppDocument) {
    setPreviewDocument(document)
    setIsPreviewLoading(true)
    revokePreviewUrl(previewUrl)
    setPreviewUrl(null)

    try {
      const blob = await getDocumentBlob(parent, document.publicId)
      setPreviewUrl(URL.createObjectURL(blob))
    } catch {
      setError("Impossible d’ouvrir ce document.")
      setPreviewDocument(null)
    } finally {
      setIsPreviewLoading(false)
    }
  }

  async function downloadDocument(document: AppDocument) {
    try {
      const blob = await getDocumentBlob(parent, document.publicId, true)
      const url = URL.createObjectURL(blob)
      const link = globalThis.document.createElement("a")
      link.href = url
      link.download = document.originalFilename ?? document.name
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      setError("Impossible de télécharger ce document.")
    }
  }

  return (
    <Card>
      {(!hideTitle || canManage) && (
        <CardHeader
          className={
            "flex flex-col gap-3 sm:flex-row sm:items-center " +
            "sm:justify-between"
          }
        >
          {!hideTitle && (
            <CardTitle className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              Documents
            </CardTitle>
          )}
          {canManage && (
            <Button type="button" onClick={openCreateForm}>
              <Plus />
              Ajouter un document
            </Button>
          )}
        </CardHeader>
      )}

      <CardContent className="space-y-4">
        {error && (
          <div className={DESTRUCTIVE_MESSAGE_CLASS}>
            {error}
          </div>
        )}

        {renderDocumentsContent({
          canDelete,
          canManage,
          documents,
          emptyLabel,
          isLoading,
          onDelete: setDocumentToDelete,
          onDownload: downloadDocument,
          onEdit: openEditForm,
          onPreview: openPreview,
        })}
      </CardContent>

      <DocumentFormDialog
        document={editingDocument}
        form={form}
        isOpen={isFormOpen}
        isSaving={isSaving}
        error={formError}
        onFormChange={setForm}
        onOpenChange={(open) => !isSaving && setIsFormOpen(open)}
        onSubmit={submitForm}
      />

      <DocumentPreviewDialog
        document={previewDocument}
        previewUrl={previewUrl}
        isLoading={isPreviewLoading}
        onDownload={downloadDocument}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewDocument(null)
            revokePreviewUrl(previewUrl)
            setPreviewUrl(null)
          }
        }}
      />

      <ConfirmDialog
        open={documentToDelete !== null}
        title="Archiver le document ?"
        description={
          documentToDelete
            ? `${documentToDelete.name} sera masqué de la plateforme.`
            : ""
        }
        confirmLabel="Archiver"
        isLoading={isDeleting}
        onOpenChange={(open) => {
          if (!isDeleting && !open) {
            setDocumentToDelete(null)
          }
        }}
        onConfirm={confirmDelete}
      />
    </Card>
  )
}

function DocumentFormDialog({
  document,
  form,
  isOpen,
  isSaving,
  error,
  onFormChange,
  onOpenChange,
  onSubmit,
}: Readonly<{
  document: AppDocument | null
  form: DocumentFormState
  isOpen: boolean
  isSaving: boolean
  error: string
  onFormChange: (form: DocumentFormState) => void
  onOpenChange: (open: boolean) => void
  onSubmit: (event: FormEvent) => void
}>) {
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const pendingInputRef = useRef<HTMLInputElement | null>(null)

  function selectFile(file: File | null) {
    if (file && requiresDocumentSizeConfirmation(file)) {
      return
    }

    onFormChange({
      ...form,
      file,
      name: file ? documentDisplayName(file.name) : "",
    })
  }

  return (
    <>
      <LargeDocumentWarningDialog
        file={pendingFile}
        onCancel={() => {
          if (pendingInputRef.current) {
            pendingInputRef.current.value = ""
          }
          pendingInputRef.current = null
          setPendingFile(null)
        }}
        onConfirm={() => {
          if (pendingFile) {
            onFormChange({
              ...form,
              file: pendingFile,
              name: documentDisplayName(pendingFile.name),
            })
          }
          pendingInputRef.current = null
          setPendingFile(null)
        }}
      />
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {document ? "Modifier le document" : "Ajouter un document"}
            </DialogTitle>
            <DialogDescription>
              {document
                ? "Modifiez le nom ou la description du document."
                : "Ajoutez un fichier à votre profil."}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <FormErrorMessage message={error} />
          )}

          {!document && (
            <Field label="Fichier" required>
              <Input
                type="file"
                required
                disabled={isSaving}
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null
                  if (file && requiresDocumentSizeConfirmation(file)) {
                    pendingInputRef.current = event.target
                    setPendingFile(file)
                  }
                  selectFile(file)
                }}
              />
            </Field>
          )}

          <Field label="Nom" required>
            <Input
              value={form.name}
              required
              disabled={isSaving}
              onChange={(event) =>
                onFormChange({ ...form, name: event.target.value })
              }
            />
          </Field>

          <Field label="Description">
            <Textarea
              value={form.description}
              disabled={isSaving}
              onChange={(event) =>
                onFormChange({ ...form, description: event.target.value })
              }
            />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isSaving}>
              <Upload />
              {isSaving ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

function FormErrorMessage({
  message,
}: Readonly<{
  message: string
}>) {
  return (
    <div className={DESTRUCTIVE_MESSAGE_CLASS}>
      {message}
      {message === FILE_TOO_LARGE_MESSAGE && (
        <>
          {" "}
          <a
            href={PDF_COMPRESSOR_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline underline-offset-2"
          >
            Compresser PDF
          </a>
        </>
      )}
    </div>
  )
}

function renderDocumentsContent({
  canDelete,
  canManage,
  documents,
  emptyLabel,
  isLoading,
  onDelete,
  onDownload,
  onEdit,
  onPreview,
}: Readonly<{
  canDelete: boolean
  canManage: boolean
  documents: AppDocument[]
  emptyLabel: string
  isLoading: boolean
  onDelete: (document: AppDocument) => void
  onDownload: (document: AppDocument) => Promise<void>
  onEdit: (document: AppDocument) => void
  onPreview: (document: AppDocument) => Promise<void>
}>) {
  if (isLoading) {
    return <DocumentsListPlaceholder />
  }

  if (documents.length === 0) {
    return (
      <div
        className={
          "rounded-lg border border-dashed p-6 text-sm " +
          "text-muted-foreground"
        }
      >
        {emptyLabel}
        <Quip />
      </div>
    )
  }

  return (
    <div className="divide-y rounded-lg border">
      {documents.map((document) => (
        <DocumentRow
          key={document.publicId}
          canDelete={canDelete}
          canManage={canManage}
          document={document}
          onDelete={onDelete}
          onDownload={onDownload}
          onEdit={onEdit}
          onPreview={onPreview}
        />
      ))}
    </div>
  )
}

function DocumentRow({
  canDelete,
  canManage,
  document,
  onDelete,
  onDownload,
  onEdit,
  onPreview,
}: Readonly<{
  canDelete: boolean
  canManage: boolean
  document: AppDocument
  onDelete: (document: AppDocument) => void
  onDownload: (document: AppDocument) => Promise<void>
  onEdit: (document: AppDocument) => void
  onPreview: (document: AppDocument) => Promise<void>
}>) {
  return (
    <div
      className={
        "flex flex-col gap-3 p-4 lg:flex-row lg:items-center " +
        "lg:justify-between"
      }
    >
      <div className="min-w-0 space-y-1">
        <div className="truncate font-medium">
          {document.name || "Document sans nom"}
        </div>
        <div
          className={
            "flex flex-wrap gap-x-3 gap-y-1 text-xs " +
            "text-muted-foreground"
          }
        >
          <span>Ajouté le {formatDate(document.createdAt)}</span>
          <span>Modifié le {formatDate(document.updatedAt)}</span>
          <span>{formatFileDetails(document)}</span>
        </div>
        <div className="text-sm text-muted-foreground">
          {shortDescription(document.description)}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => void onPreview(document)}
        >
          <Eye />
          Voir
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => void onDownload(document)}
        >
          <Download />
          Télécharger
        </Button>
        {canManage && (
          <Button
            type="button"
            variant="outline"
            onClick={() => onEdit(document)}
          >
            <Pencil />
            Modifier
          </Button>
        )}
        {canDelete && (
          <Button
            type="button"
            variant="destructive"
            onClick={() => onDelete(document)}
          >
            <Trash2 />
            Archiver
          </Button>
        )}
      </div>
    </div>
  )
}

function errorMessage(caught: unknown, fallback: string) {
  if (caught instanceof AxiosError) {
    const message =
      caught.response?.data?.message ?? caught.response?.data?.detail
    if (typeof message === "string" && message.trim()) {
      return message
    }

    if (caught.response?.status === 413) {
      return FILE_TOO_LARGE_MESSAGE
    }
  }

  return fallback
}

function DocumentPreviewDialog({
  document,
  previewUrl,
  isLoading,
  onDownload,
  onOpenChange,
}: Readonly<{
  document: AppDocument | null
  previewUrl: string | null
  isLoading: boolean
  onDownload: (document: AppDocument) => Promise<void>
  onOpenChange: (open: boolean) => void
}>) {
  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="!inset-0 !top-0 !left-0 !h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 !gap-0 !rounded-none !p-0 sm:!inset-auto sm:!top-1/2 sm:!left-1/2 sm:!h-[90dvh] sm:!w-[min(96vw,72rem)] sm:!-translate-x-1/2 sm:!-translate-y-1/2 sm:!rounded-xl"
      >
        <DialogHeader className="flex min-w-0 flex-row items-center justify-between gap-2 border-b px-3 py-2 sm:px-4">
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate">{document?.name ?? "Document"}</DialogTitle>
            {document?.originalFilename && (
              <DialogDescription className="truncate">{document.originalFilename}</DialogDescription>
            )}
          </div>
          {document && (
            <Button type="button" size="icon-sm" variant="outline" aria-label="Télécharger le document" onClick={() => void onDownload(document)}>
              <Download />
            </Button>
          )}
          <DialogClose asChild>
            <Button type="button" size="icon-sm" variant="outline" aria-label="Fermer le lecteur">
              <X />
            </Button>
          </DialogClose>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted/40">
          {isLoading && (
            <div className="flex flex-1 items-center justify-center p-6">
              <Skeleton className="h-full max-h-96 w-full max-w-3xl" />
            </div>
          )}
          {!isLoading && document && previewUrl && (
            <PreviewContent document={document} previewUrl={previewUrl} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function DocumentsListPlaceholder() {
  const placeholders = placeholderIds("document-placeholder", 3)

  return (
    <div className="space-y-2">
      {placeholders.map((placeholder) => (
        <div
          key={placeholder}
          className="rounded-lg border border-foreground/10 p-3"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-5 w-52 max-w-full" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function placeholderIds(prefix: string, count: number) {
  return Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`)
}

function PreviewContent({
  document,
  previewUrl,
}: Readonly<{
  document: AppDocument
  previewUrl: string
}>) {
  if (isPdf(document)) {
    return <PdfViewer url={previewUrl} />
  }

  if (isImage(document)) {
    return (
      <img
        src={previewUrl}
        alt={document.name}
        className="h-full w-full object-contain"
      />
    )
  }

  return (
    <div
      className={
        "flex h-full flex-col items-center justify-center gap-3 p-6 " +
        "text-center text-sm text-muted-foreground"
      }
    >
      <FileText className="h-10 w-10" />
      <div>Aperçu indisponible pour ce type de fichier.</div>
      <Button variant="outline" asChild>
        <a href={previewUrl} target="_blank" rel="noreferrer">
          Ouvrir dans un nouvel onglet
        </a>
      </Button>
    </div>
  )
}

function Field({
  label,
  required = false,
  children,
}: Readonly<{
  label: string
  required?: boolean
  children: ReactNode
}>) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <LabelText label={label} required={required} />
      {children}
    </label>
  )
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value))
}

function formatFileDetails(document: AppDocument) {
  const extension = document.extension
    ? document.extension.toUpperCase()
    : "Fichier"
  const size = document.size == null ? null : formatBytes(document.size)

  return size ? `${extension} ・ ${size}` : extension
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} o`
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} Ko`

  return `${(size / 1024 / 1024).toFixed(1)} Mo`
}

function shortDescription(description?: string | null) {
  if (!description) return "Aucune description à afficher"

  return description.length > 80
    ? `${description.slice(0, 80)}...`
    : description
}

function isPdf(document: AppDocument) {
  return (
    document.extension?.toLowerCase() === "pdf" ||
    document.mimeType === "application/pdf"
  )
}

function isImage(document: AppDocument) {
  return document.mimeType?.startsWith("image/") ?? false
}

function revokePreviewUrl(url: string | null) {
  if (url) {
    URL.revokeObjectURL(url)
  }
}

function createDocument(
  parent: DocumentParent,
  payload: { name: string; description: string | null; file: File },
) {
  return createParentDocument(parent, payload)
}

function updateDocument(
  parent: DocumentParent,
  publicId: string,
  payload: { name: string; description: string | null },
) {
  return updateParentDocument(parent, publicId, payload)
}

function deleteDocument(parent: DocumentParent, publicId: string) {
  return deleteParentDocument(parent, publicId)
}

function getDocumentBlob(
  parent: DocumentParent,
  publicId: string,
  download = false,
) {
  return getParentDocumentBlob(parent, publicId, download)
}
