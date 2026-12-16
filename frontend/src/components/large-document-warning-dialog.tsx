import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PDF_COMPRESSOR_URL } from "@/lib/form-documents"

export function LargeDocumentWarningDialog({
  file,
  onCancel,
  onConfirm,
}: Readonly<{
  file: File | null
  onCancel: () => void
  onConfirm: () => void
}>) {
  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Document volumineux</DialogTitle>
          <DialogDescription>
            {file?.name ?? "Ce fichier"} dépasse 8 Mo. Son import peut prendre
            plus de temps et occuper davantage d’espace de stockage. Vous
            pouvez le compresser ou confirmer son import jusqu’à 20 Mo.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="button" variant="outline" asChild>
            <a href={PDF_COMPRESSOR_URL} target="_blank" rel="noreferrer">
              Compresser le PDF
            </a>
          </Button>
          <Button type="button" onClick={onConfirm}>
            Importer quand même
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
