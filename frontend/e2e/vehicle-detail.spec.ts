import path from "node:path"

import { expect, test } from "@playwright/test"

import { createVehicle, loginAsAdmin, pickOption } from "./helpers"

test.describe("Vehicle detail", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
    await createVehicle(page)
  })

  test("creates a maintenance plan", async ({ page }) => {
    await page.getByRole("button", { name: "Ajouter un plan" }).click()
    const dialog = page.getByRole("dialog")
    await pickOption(dialog, /Type d’entretien/, "Vidange annuelle")
    await dialog.getByLabel(/^Intervalle \(km\)/).fill("10000")
    await dialog.getByRole("button", { name: "Enregistrer" }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText("Vidange annuelle")).toBeVisible()
  })

  test("uploads a document", async ({ page }) => {
    await page.getByRole("button", { name: "Ajouter un document" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.locator('input[type="file"]').setInputFiles(
      path.join(import.meta.dirname, "fixtures", "e2e-document.txt"),
    )
    await dialog.getByLabel(/^Nom/).fill("E2E document")
    await dialog.getByRole("button", { name: "Enregistrer" }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText("E2E document")).toBeVisible()
  })
})
