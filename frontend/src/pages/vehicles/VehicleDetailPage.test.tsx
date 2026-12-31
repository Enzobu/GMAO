import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import VehicleDetailPage from "@/pages/vehicles/VehicleDetailPage"

const mocks = vi.hoisted(() => ({
  getVehicle: vi.fn(),
  deleteVehicle: vi.fn(),
  getVehicleHistoryArchive: vi.fn(),
}))

vi.mock("@/api/vehicles", () => mocks)
vi.mock("@/components/documents-panel", () => ({
  DocumentsPanel: () => <div />,
}))
vi.mock("@/components/maintenance-plans-panel", () => ({
  MaintenancePlansPanel: () => <div />,
}))

function vehicleWithStatus(status: string) {
  return {
    id: 42,
    name: "Zx-6r",
    brand: "Kawasaki",
    model: "ZX-6R",
    registration: "ZX-636-KW",
    type: "motorcycle",
    status: "active",
    user: { id: 1 },
    maintenances: [
      {
        id: 7,
        status,
        mileage: 1000,
        isExternal: false,
        startedAt: "2026-12-19T00:00:00+00:00",
        finishedAt: "2026-12-19T00:00:00+00:00",
        maintenanceType: { id: 1, name: "Autre réparation" },
      },
    ],
  }
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/vehicles/42?onglet=interventions"]}>
      <Routes>
        <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe("VehicleDetailPage last intervention", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // jsdom has neither matchMedia nor element scrolling, used by the tab bar.
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    Element.prototype.scrollTo = vi.fn()
  })

  it("shows the status in French instead of the raw API value", async () => {
    mocks.getVehicle.mockResolvedValue(vehicleWithStatus("completed"))
    renderPage()

    expect(await screen.findByText("Terminé")).toBeInTheDocument()
    expect(screen.queryByText("completed")).toBeNull()
  })
})
