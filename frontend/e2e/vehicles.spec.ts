import { expect, test } from "@playwright/test"

import { fillVehicleForm, loginAsAdmin, uniquePlate } from "./helpers"

test.describe("Vehicles", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test("creates a vehicle and shows its detail page", async ({ page }) => {
    const plate = uniquePlate()
    await fillVehicleForm(page, plate)
    await page.getByRole("button", { name: "Enregistrer" }).click()

    await expect(page).toHaveURL(/\/vehicles\/\d+$/)
    await expect(page.getByText(plate).first()).toBeVisible()
  })

  test("shows an error when the registration already exists (422)", async ({ page }) => {
    const plate = uniquePlate()
    await fillVehicleForm(page, plate)
    await page.getByRole("button", { name: "Enregistrer" }).click()
    await expect(page).toHaveURL(/\/vehicles\/\d+$/)

    await fillVehicleForm(page, plate)
    // The API must answer 422 (validation), not 500.
    const response = page.waitForResponse(
      (r) => r.url().endsWith("/api/vehicles") && r.request().method() === "POST",
    )
    await page.getByRole("button", { name: "Enregistrer" }).click()
    expect((await response).status()).toBe(422)

    // The API message is shown under the registration field.
    await expect(
      page.getByRole("alert").filter({ hasText: "Cette plaque d’immatriculation existe déjà." }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/vehicles\/new$/)
  })
})
