import { api } from "@/api/client"
import { useAuthStore } from "@/stores/auth-store"

export async function login(payload: {
  email: string
  password: string
}) {
  const response = await api.post("/login", payload)

  return response.data
}

export async function getMe() {
  const response = await api.get("/me")

  return response.data
}

// Ends the session on the server (revokes the refresh token chain). Best effort:
// the local logout must happen even if the network is down.
export async function revokeSession() {
  const refreshToken = useAuthStore.getState().refreshToken

  if (!refreshToken) {
    return
  }

  try {
    await api.post("/logout", { refresh_token: refreshToken })
  } catch {
    // Nothing to do: the token expires by itself.
  }
}
