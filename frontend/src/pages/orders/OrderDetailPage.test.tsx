import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import OrderDetailPage from "@/pages/orders/OrderDetailPage"
import { useAuthStore } from "@/stores/auth-store"

const mocks = vi.hoisted(() => ({
  getPurchaseOrder: vi.fn(),
  deletePurchaseOrder: vi.fn(),
}))

vi.mock("@/api/purchase-orders", () => ({
  getPurchaseOrder: mocks.getPurchaseOrder,
  deletePurchaseOrder: mocks.deletePurchaseOrder,
}))
vi.mock("@/components/documents-panel", () => ({
  DocumentsPanel: () => <div>Factures</div>,
}))

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/orders/3"]}>
      <Routes>
        <Route path="/orders/:id" element={<OrderDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function loginAs(roles: string[]) {
  useAuthStore.setState({
    user: { id: 1, email: "a@b.c", roles } as never,
  })
}

describe("OrderDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getPurchaseOrder.mockResolvedValue({
      id: 3,
      orderedAt: "2026-05-01T00:00:00+00:00",
      supplier: { id: 1, name: "Garage Dupont" },
      reference: "CMD-42",
      notes: "Plaquettes",
      vehicles: [
        { id: 42, name: "Zx-6r", registration: "zx-636-kw" },
      ],
    })
  })

  it("shows the order and links its vehicles", async () => {
    loginAs(["ROLE_USER"])
    renderPage()

    expect(await screen.findByText("CMD-42")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Zx-6r/ })).toHaveAttribute(
      "href",
      "/vehicles/42",
    )
    expect(screen.getByText("Plaquettes")).toBeInTheDocument()
  })

  it("hides the write actions from a non-admin", async () => {
    loginAs(["ROLE_USER"])
    renderPage()

    await screen.findByText("CMD-42")

    expect(screen.queryByRole("link", { name: /Modifier/ })).toBeNull()
    expect(screen.queryByRole("button", { name: /Supprimer/ })).toBeNull()
    expect(screen.getByText("Lecture seule")).toBeInTheDocument()
  })

  it("shows the write actions to an admin", async () => {
    loginAs(["ROLE_ADMIN"])
    renderPage()

    await screen.findByText("CMD-42")

    expect(screen.getByRole("link", { name: /Modifier/ })).toHaveAttribute(
      "href",
      "/orders/3/edit",
    )
    expect(screen.getByRole("button", { name: /Supprimer/ })).toBeInTheDocument()
  })
})
