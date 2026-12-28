import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { CopyableValue } from "@/components/copyable-value"

describe("CopyableValue", () => {
  it("copies the value and levels the message up on repeated clicks", async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue()

    render(<CopyableValue value="AB-123-CD" label="l’immatriculation" />)
    const button = screen.getByRole("button", { name: /AB-123-CD/ })

    await user.click(button)
    expect(writeText).toHaveBeenCalledWith("AB-123-CD")
    expect(screen.getByRole("status")).toHaveTextContent("Copié !")

    await user.click(button)
    expect(screen.getByRole("status")).toHaveTextContent("Copié… encore")
  })

  it("says so when the clipboard is unavailable", async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"))

    render(<CopyableValue value="VIN123" label="le VIN" />)
    await user.click(screen.getByRole("button"))

    expect(screen.getByRole("status")).toHaveTextContent("Copie impossible ici")
  })
})
