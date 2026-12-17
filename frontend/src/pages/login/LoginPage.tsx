import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

import { getMe, login } from "@/api/auth"
import { loginErrorMessage } from "@/lib/login-error"
import { useAuthStore } from "@/stores/auth-store"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/password-input"

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const setTokens = useAuthStore((state) => state.setTokens)
  const setUser = useAuthStore((state) => state.setUser)

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()

    try {
      setLoading(true)
      setError("")

      const response = await login({
        email,
        password,
      })

      setTokens(response.token, response.refresh_token ?? null)

      const user = await getMe()

      setUser(user)

      navigate(loginRedirectPath(searchParams.get("redirect")), {
        replace: true,
      })
    } catch (error) {
      setError(loginErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card
      className="w-full max-w-md rounded-3xl border-border bg-card shadow-xl"
    >
      <CardHeader>
        <CardTitle className="text-2xl">
          Connexion
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleLogin}
          className="space-y-4"
        >
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <PasswordInput
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="text-right text-sm">
            <Link
              to="/reset-password/request"
              className="text-primary hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </div>

          {error && (
            <p className="text-sm text-red-500">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={loading}
          >
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function loginRedirectPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard"
  }

  if (value.startsWith("/login") || value.startsWith("/reset-password")) {
    return "/dashboard"
  }

  return value
}
