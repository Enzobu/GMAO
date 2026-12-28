import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import DashboardPage from "@/pages/dashboard/DashboardPage"
import type { DashboardData } from "@/types/dashboard"

const mocks = vi.hoisted(() => ({ getDashboard: vi.fn() }))

vi.mock("@/api/dashboard", () => ({ getDashboard: mocks.getDashboard }))
// Recharts needs real layout sizes: the chart is not what is tested here.
vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts")

  return {
    ...actual,
    ResponsiveContainer: () => null,
  }
})

const data: DashboardData = {
  stats: {
    vehicles: 1,
    maintenances: 1,
    maintenanceHealth: { percentage: 100, upToDateVehicles: 1, totalVehicles: 1 },
    alerts: 1,
  },
  maintenanceHistoryYear: 2026,
  maintenanceHistory: [],
  upcoming: [
    {
      type: "maintenance",
      severity: "warning",
      title: "Entretien Vidange",
      subtitle: "Focus",
      id: 5,
      vehicleId: 2,
      date: "2026-12-20",
      meta: "Prévu dans 2 j",
    },
    {
      type: "insurance",
      severity: "danger",
      title: "Assurance MAIF",
      subtitle: "Focus",
      id: null,
      vehicleId: null,
      date: "2026-12-10",
      meta: "Expirée",
    },
  ],
  recentActivity: [
    {
      type: "inspection",
      title: "Contrôle technique ajouté",
      subtitle: "Clio",
      id: 9,
      vehicleId: 3,
      date: "2026-12-15",
      meta: "15/12/2026",
    },
  ],
}

describe("DashboardPage activity lists", () => {
  beforeEach(() => {
    mocks.getDashboard.mockResolvedValue(data)
  })

  it("opens the item page when a line is clicked", async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    const intervention = await screen.findByRole("link", { name: /Entretien Vidange/ })
    expect(intervention).toHaveAttribute("href", "/vehicles/2/interventions/5")

    expect(screen.getByRole("link", { name: /Contrôle technique ajouté/ }))
      .toHaveAttribute("href", "/vehicles/3/inspections/9")
  })

  it("keeps a line without ids as plain text", async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    await screen.findByText("Assurance MAIF")

    expect(screen.queryByRole("link", { name: /Assurance MAIF/ })).toBeNull()
  })

  it("links a maintenance plan to the interventions tab of its vehicle", async () => {
    mocks.getDashboard.mockResolvedValue({
      ...data,
      upcoming: [
        {
          type: "maintenance_plan",
          severity: "warning",
          title: "Plan Vidange annuelle",
          subtitle: "Focus",
          id: 9,
          vehicleId: 4,
          date: "2027-01-06",
          meta: "Dû dans 13 j",
        },
      ],
    })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole("link", { name: /Plan Vidange annuelle/ }))
      .toHaveAttribute("href", "/vehicles/4?onglet=interventions")
  })

  it("folds a long list of upcoming items and expands it on demand", async () => {
    const many = Array.from({ length: 11 }, (_, index) => ({
      type: "maintenance" as const,
      severity: "danger" as const,
      title: `Entretien ${index + 1}`,
      subtitle: "Focus",
      id: index + 1,
      vehicleId: 1,
      date: "2026-12-01",
      meta: "En retard",
    }))
    mocks.getDashboard.mockResolvedValue({ ...data, upcoming: many })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    await screen.findByText("Entretien 1")
    expect(screen.queryByText("Entretien 9")).toBeNull()

    await userEvent.click(screen.getByRole("button", { name: "Voir les 3 autres" }))

    expect(screen.getByText("Entretien 11")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Réduire" })).toBeInTheDocument()
  })
})
