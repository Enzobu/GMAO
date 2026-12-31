import { expect, test } from "@playwright/test"

import { createVehicle, loginAsAdmin, pickOption } from "./helpers"

test.describe("Intervention detail actions", () => {
  test("starts then finishes an intervention from its detail page", async ({ page }) => {
    await loginAsAdmin(page)
    await createVehicle(page)
    const vehicleUrl = new URL(page.url()).pathname

    await page.goto(`${vehicleUrl}/interventions/new`)
    await pickOption(page, /^Type/, "Vidange annuelle")
    await pickOption(page, /^Statut/, "À faire")
    await page.getByRole("button", { name: "Enregistrer" }).click()
    await expect(page).toHaveURL(/\/interventions\/\d+$/)
    await expect(page.getByText("À faire").first()).toBeVisible()

    await page.getByRole("button", { name: "Démarrer" }).click()
    const startDialog = page.getByRole("dialog")
    await expect(startDialog.getByText("Date de début", { exact: true })).toBeVisible()
    await startDialog.getByRole("button", { name: "Confirmer" }).click()
    await expect(startDialog).toBeHidden()
    await expect(page.getByText("En cours").first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Démarrer" })).toBeHidden()

    await page.getByRole("button", { name: "Terminer" }).click()
    const finishDialog = page.getByRole("dialog")
    await expect(finishDialog.getByText("Date de fin", { exact: true })).toBeVisible()
    await finishDialog.getByLabel("Kilométrage").fill("1500")
    await finishDialog.getByRole("button", { name: "Confirmer" }).click()
    await expect(finishDialog).toBeHidden()
    await expect(page.getByText("Terminé").first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Terminer" })).toBeHidden()
  })
})
