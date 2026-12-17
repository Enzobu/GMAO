import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LargeDocumentWarningDialog } from "@/components/large-document-warning-dialog"
import { PDF_COMPRESSOR_URL } from "@/lib/form-documents"

describe("LargeDocumentWarningDialog", () => {
  it("renders nothing when there is no file", () => {
    render(
      <LargeDocumentWarningDialog file={null} onCancel={vi.fn()} onConfirm={vi.fn()} />,
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("shows the filename and the compressor link", () => {
    const file = new File(["x"], "gros.pdf", { type: "application/pdf" })
    render(
      <LargeDocumentWarningDialog file={file} onCancel={vi.fn()} onConfirm={vi.fn()} />,
    )

    expect(screen.getByRole("dialog")).toHaveTextContent("gros.pdf")
    expect(screen.getByRole("link", { name: "Compresser le PDF" })).toHaveAttribute(
      "href",
      PDF_COMPRESSOR_URL,
    )
  })

  it("calls onConfirm and onCancel from the matching buttons", async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    const file = new File(["x"], "gros.pdf", { type: "application/pdf" })
    render(
      <LargeDocumentWarningDialog file={file} onCancel={onCancel} onConfirm={onConfirm} />,
    )

    await user.click(screen.getByRole("button", { name: "Importer quand même" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Annuler" }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
