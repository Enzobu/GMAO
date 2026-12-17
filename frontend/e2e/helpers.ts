import { expect, type Locator, type Page } from "@playwright/test"

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@example.com"

function adminPassword(): string {
  const password = process.env.E2E_ADMIN_PASSWORD
  if (!password) {
    throw new Error("E2E_ADMIN_PASSWORD is required (password of the fixture admin account).")
  }
  return password
}

export async function loginAsAdmin(page: Page) {
  await page.goto("/login")
  await page.getByPlaceholder("Email").fill(ADMIN_EMAIL)
  await page.getByPlaceholder("Mot de passe").fill(adminPassword())
  await page.getByRole("button", { name: "Se connecter" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

// Unique per run so the specs can be replayed on the same database.
export function uniquePlate(): string {
  const letters = () => String.fromCharCode(65 + Math.floor(Math.random() * 26))
  const digits = String(Math.floor(Math.random() * 900) + 100)
  return `${letters()}${letters()}-${digits}-${letters()}${letters()}`
}

// Custom select: open it through its trigger (name = label or current text), then
// choose an option. Options are rendered in a popover outside of any dialog.
export async function pickOption(
  scope: Page | Locator,
  trigger: string | RegExp,
  option: string | RegExp,
) {
  await scope.getByRole("button", { name: trigger }).first().click()
  const page = "goto" in scope ? scope : scope.page()
  await page.locator("[data-select-option]").filter({ hasText: option }).first().click()
}

export async function fillVehicleForm(page: Page, plate: string) {
  await page.goto("/vehicles/new")
  await page.getByLabel(/^Nom/).fill(`E2E ${plate}`)
  await page.getByLabel(/^Immatriculation/).fill(plate)
  await page.getByLabel(/^Marque/).fill("Renault")
  await page.getByLabel(/^Modèle/).fill("Master")
  await pickOption(page, /Propriétaire/, /Admin/)
  await page.getByLabel(/^Kilométrage/).fill("1000")
}

// Creates a vehicle through the UI and leaves the page on its detail view.
export async function createVehicle(page: Page): Promise<string> {
  const plate = uniquePlate()
  await fillVehicleForm(page, plate)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page).toHaveURL(/\/vehicles\/\d+$/)
  return plate
}
