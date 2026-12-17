import { AxiosError, AxiosHeaders } from "axios"
import { describe, expect, it } from "vitest"

import { loginErrorMessage } from "@/lib/login-error"

function axiosError(status?: number) {
  const config = { headers: new AxiosHeaders() }
  const response = status === undefined
    ? undefined
    : { status, statusText: "", data: {}, headers: {}, config }
  return new AxiosError("fail", undefined, config, undefined, response)
}

describe("loginErrorMessage", () => {
  it("reports invalid credentials on 401", () => {
    expect(loginErrorMessage(axiosError(401))).toBe("Identifiants invalides")
  })

  it("reports a server error on 500", () => {
    expect(loginErrorMessage(axiosError(500))).toBe("Erreur serveur, réessaie plus tard")
  })

  it("reports an unreachable server without response", () => {
    expect(loginErrorMessage(axiosError())).toBe("Serveur injoignable, vérifie ta connexion")
  })

  it("falls back to a server error for unknown errors", () => {
    expect(loginErrorMessage(new Error("boom"))).toBe("Erreur serveur, réessaie plus tard")
  })
})
