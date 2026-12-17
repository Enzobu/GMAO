import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { MileageWarningDialog } from "@/components/mileage-warning-dialog"

function renderDialog(
  props: Partial<React.ComponentProps<typeof MileageWarningDialog>> = {},
) {
  const onOpenChange = vi.fn()
  const onForce = vi.fn()

  render(
    <MileageWarningDialog
      open
      message="Le kilométrage est inférieur au précédent."
      isAdmin={false}
      isLoading={false}
      onOpenChange={onOpenChange}
      onForce={onForce}
      {...props}
    />,
  )

  return { onOpenChange, onForce }
}

describe("MileageWarningDialog", () => {
  it("displays the warning message", () => {
    renderDialog()

    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Le kilométrage est inférieur au précédent.",
    )
  })

  it("hides the force action for non-admin users", () => {
    renderDialog({ isAdmin: false })

    expect(screen.queryByRole("button", { name: "Forcer" })).not.toBeInTheDocument()
  })

  it("lets an admin force the value", async () => {
    const user = userEvent.setup()
    const { onForce } = renderDialog({ isAdmin: true })

    await user.click(screen.getByRole("button", { name: "Forcer" }))

    expect(onForce).toHaveBeenCalledTimes(1)
  })

  it("disables both actions while loading", () => {
    renderDialog({ isAdmin: true, isLoading: true })

    expect(screen.getByRole("button", { name: "Enregistrement..." })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Fermer" })).toBeDisabled()
  })
})
