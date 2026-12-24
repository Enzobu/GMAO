import axios, { AxiosError } from "axios"
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/api/client"
import { useAuthStore } from "@/stores/auth-store"

const originalAdapter = api.defaults.adapter
const originalLocation = globalThis.location

function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
    status: 401,
    statusText: "Unauthorized",
    data: {},
    headers: {},
    config,
  })
}

// Accepts only the "fresh" access token, like the API once the old one expired.
const adapter: AxiosAdapter = async (config) => {
  if (config.headers.Authorization === "Bearer fresh") {
    return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config }
  }

  throw unauthorized(config)
}

function login(token: string, refreshToken: string | null) {
  useAuthStore.getState().setTokens(token, refreshToken ?? "")
  if (refreshToken === null) {
    localStorage.removeItem("refreshToken")
    useAuthStore.setState({ refreshToken: null })
  }
}

describe("api client session refresh", () => {
  beforeEach(() => {
    api.defaults.adapter = adapter
    Object.defineProperty(globalThis, "location", {
      configurable: true,
      value: { pathname: "/vehicles", search: "", hash: "", href: "" },
    })
  })

  afterEach(() => {
    api.defaults.adapter = originalAdapter
    Object.defineProperty(globalThis, "location", {
      configurable: true,
      value: originalLocation,
    })
    useAuthStore.getState().logout()
    vi.restoreAllMocks()
  })

  it("refreshes an expired access token and replays the request", async () => {
    login("expired", "refresh-1")
    const post = vi.spyOn(axios, "post").mockResolvedValue({
      data: { token: "fresh", refresh_token: "refresh-2" },
    })

    const response = await api.get("/vehicles")

    expect(response.data).toEqual({ ok: true })
    expect(post).toHaveBeenCalledTimes(1)
    expect(post.mock.calls[0][1]).toEqual({ refresh_token: "refresh-1" })
    expect(useAuthStore.getState().token).toBe("fresh")
    expect(localStorage.getItem("refreshToken")).toBe("refresh-2")
    expect(globalThis.location.href).toBe("")
  })

  it("shares one refresh between simultaneous failing requests", async () => {
    login("expired", "refresh-1")
    const post = vi.spyOn(axios, "post").mockResolvedValue({
      data: { token: "fresh", refresh_token: "refresh-2" },
    })

    const responses = await Promise.all([
      api.get("/vehicles"),
      api.get("/parts"),
      api.get("/interventions"),
    ])

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200])
    expect(post).toHaveBeenCalledTimes(1)
  })

  it("logs out and goes to the login page when the refresh is refused", async () => {
    login("expired", "revoked")
    vi.spyOn(axios, "post").mockRejectedValue(
      new AxiosError("Unauthorized", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 401,
        statusText: "Unauthorized",
        data: {},
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      }),
    )

    await expect(api.get("/vehicles")).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(useAuthStore.getState().token).toBeNull()
    expect(localStorage.getItem("refreshToken")).toBeNull()
    expect(globalThis.location.href).toBe("/login?redirect=%2Fvehicles")
  })

  it("keeps the session when the refresh fails because the network is down", async () => {
    login("expired", "refresh-1")
    vi.spyOn(axios, "post").mockRejectedValue(new AxiosError("Network Error"))

    await expect(api.get("/vehicles")).rejects.toBeDefined()

    expect(useAuthStore.getState().token).toBe("expired")
    expect(localStorage.getItem("refreshToken")).toBe("refresh-1")
    expect(globalThis.location.href).toBe("")
  })

  it("logs out right away when there is no refresh token", async () => {
    login("expired", null)
    const post = vi.spyOn(axios, "post")

    await expect(api.get("/vehicles")).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(post).not.toHaveBeenCalled()
    expect(useAuthStore.getState().token).toBeNull()
    expect(globalThis.location.href).toBe("/login?redirect=%2Fvehicles")
  })

  it("takes the tokens another tab already refreshed instead of refreshing again", async () => {
    login("expired", "refresh-1")
    // Another tab refreshed: localStorage holds the new pair, this tab is stale.
    localStorage.setItem("token", "fresh")
    localStorage.setItem("refreshToken", "refresh-2")
    const post = vi.spyOn(axios, "post")

    const response = await api.get("/vehicles")

    expect(response.status).toBe(200)
    expect(post).not.toHaveBeenCalled()
    expect(useAuthStore.getState().refreshToken).toBe("refresh-2")
  })

  it("does not try to refresh a failed login", async () => {
    login("expired", "refresh-1")
    const post = vi.spyOn(axios, "post")

    await expect(api.post("/login", {})).rejects.toBeDefined()

    expect(post).not.toHaveBeenCalled()
    expect(useAuthStore.getState().token).toBe("expired")
  })
})
