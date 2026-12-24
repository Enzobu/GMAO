import { expect, test } from "@playwright/test"

import { loginAsAdmin } from "./helpers"

test.describe("Session", () => {
  test("survives the expiry of the access token thanks to the refresh token", async ({ page }) => {
    await loginAsAdmin(page)
    const before = await page.evaluate(() => localStorage.getItem("refreshToken"))
    expect(before).toBeTruthy()

    // An expired access token: the API answers 401, the front must refresh and replay.
    await page.evaluate(() => localStorage.setItem("token", "expired.invalid.token"))
    const refresh = page.waitForResponse(
      (r) => r.url().endsWith("/api/token/refresh") && r.request().method() === "POST",
    )
    await page.goto("/vehicles")

    expect((await refresh).status()).toBe(200)
    await expect(page).toHaveURL(/\/vehicles$/)
    await expect(page.getByRole("heading", { name: /Véhicules/ }).first()).toBeVisible()

    // The refresh token is single-use: a new one replaced it.
    const after = await page.evaluate(() => localStorage.getItem("refreshToken"))
    expect(after).toBeTruthy()
    expect(after).not.toBe(before)
  })

  test("sends the user back to the login page when the refresh token is revoked", async ({ page }) => {
    await loginAsAdmin(page)

    await page.evaluate(() => {
      localStorage.setItem("token", "expired.invalid.token")
      localStorage.setItem("refreshToken", "revoked-or-unknown")
    })
    await page.goto("/vehicles")

    await expect(page).toHaveURL(/\/login\?redirect=%2Fvehicles$/)
  })

  test("logging out revokes the refresh token on the server", async ({ page, request }) => {
    await loginAsAdmin(page)
    const refreshToken = await page.evaluate(() => localStorage.getItem("refreshToken"))

    await page.getByText("Admin DEMO").click()
    await page.getByRole("menuitem", { name: "Déconnexion" }).click()
    await expect(page).toHaveURL(/\/login$/)

    const apiUrl = process.env.E2E_API_URL ?? "http://127.0.0.1:8000/api"
    const response = await request.post(`${apiUrl}/token/refresh`, {
      data: { refresh_token: refreshToken },
    })
    expect(response.status()).toBe(401)
  })
})
