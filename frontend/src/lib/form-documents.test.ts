import { describe, expect, it } from "vitest"

import {
  DOCUMENT_SIZE_WARNING_THRESHOLD,
  MAX_DOCUMENT_SIZE,
  documentDisplayName,
  hasTooLargeDocument,
  removeDocumentFileInput,
  requiresDocumentSizeConfirmation,
  selectedDocumentFiles,
  updateDocumentFileInput,
  updateDocumentNameInput,
  type DocumentFileInput,
} from "@/lib/form-documents"

function fileOfSize(size: number, name = "doc.pdf") {
  const file = new File(["x"], name, { type: "application/pdf" })
  Object.defineProperty(file, "size", { value: size })
  return file
}

function input(id: string, file: File | null, name = ""): DocumentFileInput {
  return { id, file, name }
}

describe("requiresDocumentSizeConfirmation", () => {
  it("does not ask for confirmation up to the warning threshold", () => {
    expect(
      requiresDocumentSizeConfirmation(fileOfSize(DOCUMENT_SIZE_WARNING_THRESHOLD)),
    ).toBe(false)
  })

  it("asks for confirmation between the threshold and the maximum", () => {
    expect(
      requiresDocumentSizeConfirmation(fileOfSize(DOCUMENT_SIZE_WARNING_THRESHOLD + 1)),
    ).toBe(true)
    expect(requiresDocumentSizeConfirmation(fileOfSize(MAX_DOCUMENT_SIZE))).toBe(true)
  })

  it("does not ask for confirmation above the maximum (rejected instead)", () => {
    expect(requiresDocumentSizeConfirmation(fileOfSize(MAX_DOCUMENT_SIZE + 1))).toBe(false)
  })
})

describe("hasTooLargeDocument", () => {
  it("detects a file above the maximum size", () => {
    expect(
      hasTooLargeDocument([input("a", fileOfSize(MAX_DOCUMENT_SIZE + 1))]),
    ).toBe(true)
  })

  it("accepts a file exactly at the maximum size and empty inputs", () => {
    expect(
      hasTooLargeDocument([input("a", fileOfSize(MAX_DOCUMENT_SIZE)), input("b", null)]),
    ).toBe(false)
  })
})

describe("documentDisplayName", () => {
  it("replaces underscores and capitalizes the filename", () => {
    expect(documentDisplayName("carte_grise.pdf")).toBe("Carte grise.pdf")
  })

  it("falls back to a default name", () => {
    expect(documentDisplayName("   ")).toBe("Document")
  })
})

describe("document inputs list", () => {
  it("appends a new empty input when a file is set on the last one", () => {
    const result = updateDocumentFileInput(
      [input("a", null)],
      "a",
      fileOfSize(10, "facture_mars.pdf"),
    )

    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({ id: "a", name: "Facture mars.pdf" })
    expect(result[1].file).toBeNull()
  })

  it("does not append an input when the edited one is not the last", () => {
    const result = updateDocumentFileInput(
      [input("a", fileOfSize(1)), input("b", null)],
      "a",
      fileOfSize(2, "autre.pdf"),
    )

    expect(result).toHaveLength(2)
  })

  it("clears the name when the file is removed from an input", () => {
    const [first] = updateDocumentFileInput(
      [input("a", fileOfSize(1), "Nom")],
      "a",
      null,
    )

    expect(first).toMatchObject({ file: null, name: "" })
  })

  it("renames only the targeted input", () => {
    const result = updateDocumentNameInput(
      [input("a", null, "A"), input("b", null, "B")],
      "b",
      "Nouveau",
    )

    expect(result.map((item) => item.name)).toEqual(["A", "Nouveau"])
  })

  it("keeps a trailing empty input after a removal", () => {
    const result = removeDocumentFileInput(
      [input("a", fileOfSize(1)), input("b", null)],
      "a",
    )

    expect(result).toHaveLength(1)
    expect(result[0].file).toBeNull()
  })

  it("adds a trailing empty input when the last file input is removed", () => {
    const result = removeDocumentFileInput(
      [input("a", fileOfSize(1)), input("b", fileOfSize(1))],
      "a",
    )

    expect(result).toHaveLength(2)
    expect(result.at(-1)?.file).toBeNull()
  })
})

describe("selectedDocumentFiles", () => {
  it("keeps only filled inputs and falls back on the filename when the name is blank", () => {
    const result = selectedDocumentFiles([
      input("a", fileOfSize(1, "contrat_assurance.pdf"), "   "),
      input("b", null),
      input("c", fileOfSize(1, "x.pdf"), "  Mon nom  "),
    ])

    expect(result.map((item) => item.name)).toEqual([
      "Contrat assurance.pdf",
      "Mon nom",
    ])
  })
})
