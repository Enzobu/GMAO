import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import InterventionDetailPage from "@/pages/interventions/InterventionDetailPage"
import { useAuthStore } from "@/stores/auth-store"

const mocks = vi.hoisted(() => ({
  getIntervention: vi.fn(),
  deleteIntervention: vi.fn(),
  updateIntervention: vi.fn(),
  getVehicle: vi.fn(),
}))

vi.mock("@/api/interventions", () => ({
  getIntervention: mocks.getIntervention,
  deleteIntervention: mocks.deleteIntervention,
  updateIntervention: mocks.updateIntervention,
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

  describe("start and finish actions", () => {
    const vehicle = {
      id: 42,
      name: "Zx-6r",
      brand: "Kawasaki",
      model: "ZX-6R",
      registration: "ZX-636-KW",
      lastMileage: 1000,
      user: { id: 1 },
    }

    function interventionWith(status: string, extra = {}) {
      return {
        id: 7,
        status,
        isExternal: false,
        maintenanceType: { id: 1, name: "Pneumatiques" },
        vehicle,
        maintenanceParts: [],
        ...extra,
      }
    }

    function renderScoped() {
      useAuthStore.setState({
        user: { id: 1, email: "a@b.c", roles: ["ROLE_USER"] } as never,
      })
      mocks.getVehicle.mockResolvedValue(vehicle)
      render(
        <MemoryRouter initialEntries={["/vehicles/42/interventions/7"]}>
          <Routes>
            <Route
              path="/vehicles/:vehicleId/interventions/:interventionId"
              element={<InterventionDetailPage vehicleScoped />}
            />
          </Routes>
        </MemoryRouter>,
      )
    }

    it("starts a todo intervention with the start date dialog", async () => {
      const user = userEvent.setup()
      mocks.getIntervention.mockResolvedValue(interventionWith("todo"))
      mocks.updateIntervention.mockResolvedValue({})
      renderScoped()

      await user.click(await screen.findByRole("button", { name: /Démarrer/ }))
      expect(screen.getByText("Date de début")).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: /Terminer/ })).toBeNull()

      mocks.getIntervention.mockResolvedValue(interventionWith("in_progress"))
      await user.click(screen.getByRole("button", { name: "Confirmer" }))

      await waitFor(() => {
        expect(mocks.updateIntervention).toHaveBeenCalledWith(
          7,
          expect.objectContaining({ status: "in_progress" }),
          false,
        )
      })
      expect(
        await screen.findByRole("button", { name: /Terminer/ }),
      ).toBeInTheDocument()
    })

    it("finishes an in-progress intervention after the stock confirmation", async () => {
      const user = userEvent.setup()
      const withParts = interventionWith("in_progress", {
        maintenanceParts: [
          { id: 1, quantity: 2, part: { id: 5, partType: { id: 1, name: "Plaquettes" } } },
        ],
      })
      mocks.getIntervention.mockResolvedValue(withParts)
      mocks.updateIntervention.mockResolvedValue({})
      renderScoped()

      await user.click(await screen.findByRole("button", { name: /Terminer/ }))
      expect(screen.getByText("Date de fin")).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Confirmer" }))

      expect(await screen.findByText(/Plaquettes : -2/)).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Confirmer" }))

      await waitFor(() => {
        expect(mocks.updateIntervention).toHaveBeenCalledWith(
          7,
          expect.objectContaining({ status: "completed", mileage: 1000 }),
          false,
        )
      })
    })

    it("offers no action on a completed intervention", async () => {
      mocks.getIntervention.mockResolvedValue(interventionWith("completed"))
      renderScoped()

      await screen.findByRole("link", { name: /Modifier/ })

      expect(screen.queryByRole("button", { name: /Démarrer/ })).toBeNull()
      expect(screen.queryByRole("button", { name: /Terminer/ })).toBeNull()
    })
  })
})
