import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { MaintenancePlansPanel } from "@/components/maintenance-plans-panel"
import type { MaintenancePlan } from "@/types/maintenance-plan"

const mocks = vi.hoisted(() => ({
  createMaintenancePlan: vi.fn(),
  updateMaintenancePlan: vi.fn(),
  deleteMaintenancePlan: vi.fn(),
  getMaintenanceTypes: vi.fn(),
}))

vi.mock("@/api/maintenance-plans", () => ({
  createMaintenancePlan: mocks.createMaintenancePlan,
  updateMaintenancePlan: mocks.updateMaintenancePlan,
  deleteMaintenancePlan: mocks.deleteMaintenancePlan,
}))
vi.mock("@/api/configuration", () => ({
  getMaintenanceTypes: mocks.getMaintenanceTypes,
}))

const plans: MaintenancePlan[] = [
  {
    id: 1,
    maintenanceType: { id: 1, name: "Vidange" },
    intervalMileage: 10000,
    intervalMonths: 12,
    lastDoneAt: "2026-01-10T00:00:00+00:00",
    lastDoneMileage: 40000,
    nextDueAt: "2027-01-10T00:00:00+00:00",
    nextDueMileage: 50000,
    status: "overdue",
  },
  {
    id: 2,
    maintenanceType: { id: 4, name: "Filtre à air" },
    intervalMileage: 20000,
    status: "unknown",
  },
]

function renderPanel(props: Partial<React.ComponentProps<typeof MaintenancePlansPanel>> = {}) {
  const onChanged = vi.fn()

  render(
    <MaintenancePlansPanel
      vehicleId={7}
      plans={plans}
      canManage
      onChanged={onChanged}
      {...props}
    />,
  )

  return { onChanged }
}

describe("MaintenancePlansPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getMaintenanceTypes.mockResolvedValue([
      { id: 1, name: "Vidange" },
      { id: 2, name: "Filtre à huile" },
    ])
  })

  it("lists the plans with their status", () => {
    renderPanel()

    expect(screen.getByText("Vidange")).toBeInTheDocument()
    expect(screen.getByText("En retard")).toBeInTheDocument()
    expect(screen.getByText("À initialiser")).toBeInTheDocument()
  })

  it("shows an empty message when the vehicle has no plan", () => {
    renderPanel({ plans: [] })

    expect(
      screen.getByText("Aucun plan d’entretien défini pour ce véhicule."),
    ).toBeInTheDocument()
  })

  it("hides every management action for read-only users", () => {
    renderPanel({ canManage: false })

    expect(screen.queryByRole("button", { name: "Ajouter un plan" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Modifier le plan/ })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Supprimer le plan/ })).not.toBeInTheDocument()
  })

  it("requires an interval before calling the API", async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("button", { name: "Ajouter un plan" }))
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    expect(screen.getByText("Choisissez un type d’entretien.")).toBeInTheDocument()
    expect(mocks.createMaintenancePlan).not.toHaveBeenCalled()
  })

  it("offers only the types without a plan and creates the plan", async () => {
    const user = userEvent.setup()
    mocks.createMaintenancePlan.mockResolvedValue({})
    const { onChanged } = renderPanel()

    await user.click(screen.getByRole("button", { name: "Ajouter un plan" }))
    await user.click(await screen.findByRole("button", { name: /Type d’entretien/ }))

    // "Vidange" already has a plan: it only appears in the list, not in the options.
    expect(screen.getAllByText("Vidange")).toHaveLength(1)
    await user.click(await screen.findByText("Filtre à huile"))
    await user.type(screen.getByLabelText("Intervalle (km)"), "15000")
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() => expect(mocks.createMaintenancePlan).toHaveBeenCalledTimes(1))
    expect(mocks.createMaintenancePlan).toHaveBeenCalledWith({
      vehicle: "/api/vehicles/7",
      maintenanceType: "/api/maintenance_types/2",
      intervalMileage: 15000,
      intervalMonths: null,
      lastDoneAt: null,
      lastDoneMileage: null,
    })
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1))
  })

  it("prefills the form when editing and only sends the editable fields", async () => {
    const user = userEvent.setup()
    mocks.updateMaintenancePlan.mockResolvedValue({})
    renderPanel()

    await user.click(screen.getByRole("button", { name: "Modifier le plan Vidange" }))

    expect(screen.getByLabelText("Intervalle (km)")).toHaveValue(10000)
    expect(screen.getByLabelText("Réalisé le")).toHaveValue("2026-01-10")

    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() => expect(mocks.updateMaintenancePlan).toHaveBeenCalledWith(1, {
      intervalMileage: 10000,
      intervalMonths: 12,
      lastDoneAt: "2026-01-10",
      lastDoneMileage: 40000,
    }))
  })

  it("deletes a plan after confirmation", async () => {
    const user = userEvent.setup()
    mocks.deleteMaintenancePlan.mockResolvedValue(undefined)
    const { onChanged } = renderPanel()

    await user.click(screen.getByRole("button", { name: "Supprimer le plan Vidange" }))
    await user.click(screen.getByRole("button", { name: "Supprimer" }))

    await waitFor(() => expect(mocks.deleteMaintenancePlan).toHaveBeenCalledWith(1))
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1))
  })
})
