import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError, AxiosHeaders } from "axios"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import VehicleFormPage from "@/pages/vehicles/VehicleFormPage"

const mocks = vi.hoisted(() => ({
  createVehicle: vi.fn(),
  updateVehicle: vi.fn(),
  getVehicle: vi.fn(),
  getUsers: vi.fn(),
}))

vi.mock("@/api/vehicles", () => mocks)

function apiError(status: number, data: unknown) {
  return new AxiosError("failed", undefined, undefined, undefined, {
    status,
    statusText: "",
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  })
}

async function submitForm() {
  const user = userEvent.setup()

  render(
    <MemoryRouter>
      <VehicleFormPage />
    </MemoryRouter>,
  )

  await user.type(screen.getByLabelText(/^Nom/), "Focus")
  await user.type(screen.getByLabelText(/^Immatriculation/), "AA-123-AA")
  await user.type(screen.getByLabelText(/^Marque/), "Ford")
  await user.type(screen.getByLabelText(/^Modèle/), "Focus")
  await user.click(screen.getByRole("button", { name: "Enregistrer" }))
}

describe("VehicleFormPage validation errors", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    globalThis.scrollTo = vi.fn()
    mocks.getUsers.mockResolvedValue([])
  })

  it("shows the API message under the registration field on a 422", async () => {
    mocks.createVehicle.mockRejectedValue(apiError(422, {
      violations: [{
        propertyPath: "registration",
        message: "Cette plaque d’immatriculation existe déjà.",
      }],
    }))

    await submitForm()

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent("Cette plaque d’immatriculation existe déjà.")
    expect(screen.getByText(/Impossible d’enregistrer le véhicule/)).toBeInTheDocument()
  })

  it("keeps the generic message for a non-422 error", async () => {
    mocks.createVehicle.mockRejectedValue(apiError(500, { detail: "boom" }))

    await submitForm()

    await waitFor(() => {
      expect(screen.getByText(/Impossible d’enregistrer le véhicule/)).toBeInTheDocument()
    })
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(screen.queryByText("boom")).not.toBeInTheDocument()
  })
})
