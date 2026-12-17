import { expect, test } from "@playwright/test"

import { loginAsAdmin } from "./helpers"

test.describe("Login", () => {
  test("redirects an anonymous visitor to the login page", async ({ page }) => {
    await page.goto("/vehicles")

    await expect(page).toHaveURL(/\/login\?redirect=%2Fvehicles$/)
    await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible()
  })

  test("shows an error for invalid credentials", async ({ page }) => {
    await page.goto("/login")
    await page.getByPlaceholder("Email").fill("nobody@example.com")
    await page.getByPlaceholder("Mot de passe").fill("not-the-password")
    await page.getByRole("button", { name: "Se connecter" }).click()

    await expect(page.getByText("Identifiants invalides")).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test("logs in as admin and lands on the dashboard", async ({ page }) => {
    await loginAsAdmin(page)

    await expect(page.getByText("Admin DEMO")).toBeVisible()
  })
})

test.describe("Page shell", () => {
  // Browser auto-translation breaks React (removeChild errors) and rewrites labels
  // ("Focus" became "Se concentrer"): the page must say it is French and not translatable.
  test("declares a French, non translatable document", async ({ page }) => {
    await page.goto("/login")

    await expect(page.locator("html")).toHaveAttribute("lang", "fr")
    await expect(page.locator("html")).toHaveAttribute("translate", "no")
    await expect(page.locator('meta[name="google"]')).toHaveAttribute("content", "notranslate")
  })
})
