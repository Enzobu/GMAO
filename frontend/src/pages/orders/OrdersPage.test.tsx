import { render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { emptyCollectionPage } from "@/api/api-collection"
import OrdersPage from "@/pages/orders/OrdersPage"
import { useAuthStore } from "@/stores/auth-store"

const mocks = vi.hoisted(() => ({
  getPurchaseOrdersPage: vi.fn(),
  getSuppliers: vi.fn(),
}))

vi.mock("@/api/purchase-orders", () => ({
  getPurchaseOrdersPage: mocks.getPurchaseOrdersPage,
}))
vi.mock("@/api/configuration", () => ({ getSuppliers: mocks.getSuppliers }))

function renderPage(roles: string[]) {
  useAuthStore.setState({
    user: { id: 1, email: "a@b.c", roles } as never,
  })
  render(
    <MemoryRouter>
      <OrdersPage />
    </MemoryRouter>,
  )
}

describe("OrdersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSuppliers.mockResolvedValue([{ id: 1, name: "Garage Dupont" }])
    mocks.getPurchaseOrdersPage.mockResolvedValue({
      ...emptyCollectionPage(6),
      items: [
        {
          id: 3,
          orderedAt: "2026-05-01T00:00:00+00:00",
          supplier: { id: 1, name: "Garage Dupont" },
          reference: "CMD-42",
          vehicles: [],
        },
      ],
      totalItems: 1,
      visibleStart: 1,
      visibleEnd: 1,
    })
  })

  it("lists the orders and links to their detail", async () => {
    renderPage(["ROLE_USER"])

    const link = await screen.findByRole("link", { name: /Voir la commande/ })

    expect(link).toHaveAttribute("href", "/orders/3")
    expect(screen.getByText("N° CMD-42")).toBeInTheDocument()
  })

  it("only offers the add button to an admin", async () => {
    renderPage(["ROLE_USER"])
    await screen.findByText("N° CMD-42")

    expect(screen.queryByRole("link", { name: /Ajouter une commande/ })).toBeNull()
  })

  it("shows the add button to an admin", async () => {
    renderPage(["ROLE_ADMIN"])

    expect(
      await screen.findByRole("link", { name: /Ajouter une commande/ }),
    ).toHaveAttribute("href", "/orders/new")
  })

  it("sends no filter by default and shows the empty state", async () => {
    mocks.getPurchaseOrdersPage.mockResolvedValue(emptyCollectionPage(6))
    renderPage(["ROLE_ADMIN"])

    expect(
      await screen.findByText("Aucune commande enregistrée."),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(mocks.getPurchaseOrdersPage).toHaveBeenCalledWith(
        expect.objectContaining({ supplier: "all", dateFrom: "", dateTo: "" }),
      )
    })
  })
})
