import axios, { isAxiosError } from "axios"
import type { InternalAxiosRequestConfig } from "axios"
import { useAuthStore } from "@/stores/auth-store"

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api"

export const api = axios.create({
  baseURL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token ?? localStorage.getItem("token")

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"]
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Requests already replayed once after a refresh: never loop on a second 401.
const replayed = new WeakSet<InternalAxiosRequestConfig>()

// Shared by every request that fails while a refresh is in flight.
let refreshInFlight: Promise<string> | null = null

class RefreshRejectedError extends Error {}

async function requestNewTokens(failedToken: string | null): Promise<string> {
  const stored = localStorage.getItem("token")

  // Another tab already refreshed: take its tokens (the refresh token is
  // single-use, using it again would cut the session).
  if (stored && stored !== failedToken) {
    useAuthStore.setState({
      token: stored,
      refreshToken: localStorage.getItem("refreshToken"),
      isAuthenticated: true,
    })

    return stored
  }

  const refreshToken = localStorage.getItem("refreshToken")

  if (!refreshToken) {
    throw new RefreshRejectedError()
  }

  try {
    // Plain axios: no Authorization header, no 401 handling loop.
    const response = await axios.post<{ token: string; refresh_token: string }>(
      `${baseURL}/token/refresh`,
      { refresh_token: refreshToken },
    )

    useAuthStore
      .getState()
      .setTokens(response.data.token, response.data.refresh_token)

    return response.data.token
  } catch (error) {
    // Only an answer from the server ends the session. Offline or a server
    // error must not log the user out: they can retry later.
    if (isAxiosError(error) && error.response && error.response.status < 500
      && error.response.status !== 429) {
      throw new RefreshRejectedError()
    }

    throw error
  }
}

function refreshAccessToken(failedToken: string | null): Promise<string> {
  refreshInFlight ??= (async () => {
    try {
      // One refresh at a time across the browser tabs.
      if (navigator.locks) {
        return await navigator.locks.request("gmao-token-refresh", () =>
          requestNewTokens(failedToken),
        )
      }

      return await requestNewTokens(failedToken)
    } finally {
      refreshInFlight = null
    }
  })()

  return refreshInFlight
}

function bearerOf(config: InternalAxiosRequestConfig): string | null {
  const header = config.headers.Authorization

  return typeof header === "string" ? header.replace(/^Bearer /, "") : null
}

function redirectToLogin() {
  const isAlreadyOnLogin = globalThis.location.pathname === "/login"

  useAuthStore.getState().logout()

  if (!isAlreadyOnLogin) {
    const redirect = [
      globalThis.location.pathname,
      globalThis.location.search,
      globalThis.location.hash,
    ].join("")

    globalThis.location.href = `/login?redirect=${encodeURIComponent(redirect)}`
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config: InternalAxiosRequestConfig | undefined = error.config
    const requestUrl = config?.url ?? ""
    const isAuthRequest =
      requestUrl.includes("/login") ||
      requestUrl.includes("/logout") ||
      requestUrl.includes("/token/refresh") ||
      requestUrl.includes("/reset-password")

    if (error.response?.status !== 401 || isAuthRequest) {
      return Promise.reject(error)
    }

    const canRefresh =
      config !== undefined &&
      !replayed.has(config) &&
      localStorage.getItem("refreshToken") !== null

    if (canRefresh) {
      replayed.add(config)

      try {
        const token = await refreshAccessToken(bearerOf(config))
        config.headers.Authorization = `Bearer ${token}`

        return await api.request(config)
      } catch (refreshError) {
        // The replayed request failed for its own reasons (not a 401 from the
        // refresh): let the caller handle it as usual.
        if (!(refreshError instanceof RefreshRejectedError)) {
          return Promise.reject(refreshError)
        }
      }
    }

    redirectToLogin()

    return Promise.reject(error)
  },
)
