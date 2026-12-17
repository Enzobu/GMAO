import { isAxiosError } from "axios"

// Only a 401 means bad credentials: any other failure (500, network down)
// must not be reported as "invalid credentials", it hides real server problems.
export function loginErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response === undefined) {
      return "Serveur injoignable, vérifie ta connexion"
    }
    if (error.response.status === 401) {
      return "Identifiants invalides"
    }
  }
  return "Erreur serveur, réessaie plus tard"
}
