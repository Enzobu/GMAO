import { create } from "zustand"
import type { User } from "@/types/auth"

interface AuthState {
  token: string | null
  refreshToken: string | null
  user: User | null
  isAuthenticated: boolean

  setToken: (token: string | null) => void
  setTokens: (token: string, refreshToken: string | null) => void
  setUser: (user: User | null) => void
  logout: () => void
}

function persist(key: string, value: string | null) {
  if (value) {
    localStorage.setItem(key, value)
  } else {
    localStorage.removeItem(key)
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem("token"),
  refreshToken: localStorage.getItem("refreshToken"),
  user: null,
  isAuthenticated: !!localStorage.getItem("token"),

  setToken: (token) => {
    persist("token", token)

    set({
      token,
      isAuthenticated: !!token,
    })
  },

  // Login and refresh both return a new pair: the refresh token is single-use.
  setTokens: (token, refreshToken) => {
    persist("token", token)
    persist("refreshToken", refreshToken)

    set({
      token,
      refreshToken,
      isAuthenticated: true,
    })
  },

  setUser: (user) => set({ user }),

  logout: () => {
    localStorage.removeItem("token")
    localStorage.removeItem("refreshToken")

    set({
      token: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    })
  },
}))
