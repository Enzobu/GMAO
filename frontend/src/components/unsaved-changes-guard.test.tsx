import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter, Link, RouterProvider } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"

import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard"

function Page({ onSubmit }: Readonly<{ onSubmit?: () => void }>) {
  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
      >
        <label>
          Nom
          <input name="name" />
        </label>
      </form>
      <Link to="/other">Ailleurs</Link>
      <UnsavedChangesGuard />
    </>
  )
}

function renderPage(onSubmit?: () => void) {
  const router = createMemoryRouter([
    { path: "/", element: <Page onSubmit={onSubmit} /> },
    { path: "/other", element: <p>Autre page</p> },
  ])

  render(<RouterProvider router={router} />)
}

describe("UnsavedChangesGuard", () => {
  it("stays hidden until a form field is edited", async () => {
    renderPage()
    expect(screen.queryByText(/non enregistrées/)).toBeNull()

    await userEvent.type(screen.getByLabelText("Nom"), "x")

    expect(screen.getByText(/non enregistrées/)).toBeInTheDocument()
  })

  it("blocks leaving, then lets the user stay or leave anyway", async () => {
    renderPage()
    await userEvent.type(screen.getByLabelText("Nom"), "x")
    await userEvent.click(screen.getByRole("link", { name: "Ailleurs" }))

    expect(screen.getByRole("alert")).toHaveTextContent("Doucement")
    expect(screen.queryByText("Autre page")).toBeNull()

    await userEvent.click(screen.getByRole("button", { name: "Rester" }))
    expect(screen.queryByRole("alert")).toBeNull()

    await userEvent.click(screen.getByRole("link", { name: "Ailleurs" }))
    await userEvent.click(screen.getByRole("button", { name: "Quitter quand même" }))
    expect(screen.getByText("Autre page")).toBeInTheDocument()
  })

  it("lets the user leave once the form is submitted", async () => {
    const onSubmit = vi.fn()
    renderPage(onSubmit)
    await userEvent.type(screen.getByLabelText("Nom"), "x")
    await userEvent.click(screen.getByRole("button", { name: "Sauvegarder" }))

    expect(onSubmit).toHaveBeenCalled()
    expect(screen.queryByText(/non enregistrées/)).toBeNull()

    await userEvent.click(screen.getByRole("link", { name: "Ailleurs" }))
    expect(screen.getByText("Autre page")).toBeInTheDocument()
  })
})
