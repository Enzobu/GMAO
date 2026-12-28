import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import InterventionDetailPage from "@/pages/interventions/InterventionDetailPage"

const mocks = vi.hoisted(() => ({
  getIntervention: vi.fn(),
  deleteIntervention: vi.fn(),
  getVehicle: vi.fn(),
}))

vi.mock("@/api/interventions", () => ({
  getIntervention: mocks.getIntervention,
  deleteIntervention: mocks.deleteIntervention,
}))
vi.mock("@/api/vehicles", () => ({ getVehicle: mocks.getVehicle }))
vi.mock("@/components/documents-panel", () => ({
  DocumentsPanel: () => <div />,
}))

describe("InterventionDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getIntervention.mockResolvedValue({
      id: 7,
      status: "completed",
      isExternal: false,
      maintenanceType: { id: 1, name: "Pneumatiques" },
      vehicle: {
        id: 42,
        name: "Zx-6r",
        brand: "Kawasaki",
        model: "ZX-6R",
        registration: "ZX-636-KW",
        user: { id: 1 },
      },
      maintenanceParts: [],
    })
  })

  it("links the vehicle name to the vehicle page", async () => {
    render(
      <MemoryRouter initialEntries={["/interventions/7"]}>
        <Routes>
          <Route path="/interventions/:id" element={<InterventionDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    const link = await screen.findByRole("link", { name: "Zx-6r" })

    expect(link).toHaveAttribute("href", "/vehicles/42")
    expect(screen.getByText(/Véhicule :/)).toBeInTheDocument()
  })
})
