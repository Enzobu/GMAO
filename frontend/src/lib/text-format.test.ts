import { describe, expect, it } from "vitest"

import { capitalizeFirstLetter } from "@/lib/text-format"

describe("capitalizeFirstLetter", () => {
  it("capitalizes the first letter and keeps the rest untouched", () => {
    expect(capitalizeFirstLetter("vidange moteur")).toBe("Vidange moteur")
  })

  it("trims leading whitespace", () => {
    expect(capitalizeFirstLetter("  filtre")).toBe("Filtre")
  })

  it.each([undefined, null, ""])("returns an empty string for %p", (value) => {
    expect(capitalizeFirstLetter(value)).toBe("")
  })
})
