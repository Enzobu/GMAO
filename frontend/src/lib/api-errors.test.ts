import { AxiosError, AxiosHeaders } from "axios"
import { describe, expect, it } from "vitest"
import { getFieldErrors, getViolations, saveErrorMessage } from "./api-errors"

function apiError(status: number, data: unknown) {
  return new AxiosError("failed", undefined, undefined, undefined, {
    status,
    statusText: "",
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  })
}

const DUPLICATE_PLATE = apiError(422, {
  violations: [
    {
      propertyPath: "registration",
      message: "Cette plaque d’immatriculation existe déjà.",
    },
  ],
})

describe("api errors", () => {
  it("extracts the violations of a 422", () => {
    expect(getViolations(DUPLICATE_PLATE)).toEqual([
      {
        propertyPath: "registration",
        message: "Cette plaque d’immatriculation existe déjà.",
      },
    ])
  })

  it("maps the first message of each field", () => {
    const error = apiError(422, {
      violations: [
        { propertyPath: "email", message: "Adresse e-mail invalide." },
        { propertyPath: "email", message: "Autre message." },
        { propertyPath: "", message: "Global." },
      ],
    })

    expect(getFieldErrors(error)).toEqual({ email: "Adresse e-mail invalide." })
  })

  it("returns the violation messages instead of the fallback", () => {
    expect(saveErrorMessage(DUPLICATE_PLATE, "Générique")).toBe(
      "Cette plaque d’immatriculation existe déjà.",
    )
  })

  it("keeps the fallback for non-422 errors and unknown shapes", () => {
    expect(saveErrorMessage(apiError(500, { violations: [] }), "Générique"))
      .toBe("Générique")
    expect(saveErrorMessage(apiError(422, { detail: "x" }), "Générique"))
      .toBe("Générique")
    expect(saveErrorMessage(apiError(500, {
      violations: [{ propertyPath: "a", message: "ignoré" }],
    }), "Générique")).toBe("Générique")
    expect(saveErrorMessage(new Error("network"), "Générique")).toBe("Générique")
  })
})
