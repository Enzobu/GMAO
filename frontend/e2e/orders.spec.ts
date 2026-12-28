import path from "node:path"

import { expect, test, type Page } from "@playwright/test"

import { loginAsAdmin, pickOption } from "./helpers"

// Unique per run so the spec can be replayed on the same database.
function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`
}

async function createSupplier(page: Page, name: string) {
  await page.goto("/configuration")
  await page.getByRole("button", { name: /Fournisseurs/ }).click()
  await page.getByRole("button", { name: "Ajouter" }).last().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel(/^Nom/).fill(name)
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  return dialog
}

test.describe("Orders", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test("creates a supplier, then an order with an invoice", async ({ page }) => {
    const suffix = uniqueSuffix()
    const supplier = `E2E fournisseur ${suffix}`
    const reference = `CMD-${suffix}`

    const dialog = await createSupplier(page, supplier)
    await expect(dialog).toBeHidden()
    await expect(page.getByText(supplier)).toBeVisible()

    await page.goto("/orders/new")
    await pickOption(page, /Fournisseur/, supplier)
    await page.getByLabel(/^Numéro de commande/).fill(reference)
    await page.getByLabel(/^Notes/).fill("Commande créée par un test E2E")
    await page.locator('input[type="file"]').first().setInputFiles(
      path.join(import.meta.dirname, "fixtures", "e2e-document.txt"),
    )
    await page.getByRole("button", { name: "Enregistrer" }).click()

    await expect(page).toHaveURL(/\/orders\/\d+$/)
    await expect(page.getByText(reference).first()).toBeVisible()
    await expect(page.getByText(supplier).first()).toBeVisible()
    await expect(page.getByText("e2e-document", { exact: false }).first()).toBeVisible()

    // The list can be filtered by supplier.
    await page.goto("/orders")
    await page.getByLabel("Recherche").fill(reference)
    await expect(page.getByText(`N° ${reference}`)).toBeVisible()
  })

  test("shows the API message when a supplier already exists (422)", async ({ page }) => {
    const name = `E2E doublon ${uniqueSuffix()}`

    const first = await createSupplier(page, name)
    await expect(first).toBeHidden()

    const second = await createSupplier(page, name)
    await expect(second.getByText("Ce fournisseur existe déjà.")).toBeVisible()
  })
})
