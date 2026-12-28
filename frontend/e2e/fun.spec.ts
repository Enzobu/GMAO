import { expect, test } from "@playwright/test"

import { loginAsAdmin } from "./helpers"

test.describe("Small touches", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test("asks to save before leaving a modified form, and lets the user stay", async ({ page }) => {
    await page.goto("/vehicles/new")
    await expect(page.getByText(/non enregistrées/)).toBeHidden()

    await page.locator("form input").first().fill("Brouillon")
    await expect(page.getByText("Attention : modifications non enregistrées !")).toBeVisible()

    await page.getByRole("link", { name: "Interventions" }).first().click()
    await expect(page.getByRole("alert")).toContainText("Doucement")
    await expect(page).toHaveURL(/\/vehicles\/new$/)

    await page.getByRole("button", { name: "Rester" }).click()
    await expect(page.getByRole("alert")).toBeHidden()
    await expect(page).toHaveURL(/\/vehicles\/new$/)
  })

  test("leaves the form when the user insists", async ({ page }) => {
    await page.goto("/vehicles/new")
    await page.locator("form input").first().fill("Brouillon")
    await page.getByRole("link", { name: "Interventions" }).first().click()
    await page.getByRole("button", { name: "Quitter quand même" }).click()

    await expect(page).toHaveURL(/\/interventions$/)
  })
})
