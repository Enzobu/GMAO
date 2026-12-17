import { expect, test } from "@playwright/test"

// Needs the built app (`npm run build` then `npm run preview`): the dev server does
// not serve the manifest nor register the service worker.
test.describe("PWA", () => {
  test.skip(!process.env.E2E_PWA, "set E2E_PWA=1 and run against the built frontend")

  test("serves a valid manifest with reachable icons", async ({ page, request }) => {
    await page.goto("/login")
    const href = await page.locator('link[rel="manifest"]').getAttribute("href")
    expect(href).toBeTruthy()

    const response = await request.get(new URL(href as string, page.url()).toString())
    expect(response.ok()).toBe(true)
    const manifest = await response.json()

    expect(manifest.name).toBe("GMAO")
    expect(manifest.display).toBe("standalone")
    expect(manifest.start_url).toBe("/")
    const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes)
    expect(sizes).toContain("192x192")
    expect(sizes).toContain("512x512")
    expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === "maskable")).toBe(true)

    for (const icon of manifest.icons as { src: string }[]) {
      const iconResponse = await request.get(new URL(icon.src, page.url()).toString())
      expect(iconResponse.ok(), icon.src).toBe(true)
    }
  })

  test("registers a service worker that only precaches the app shell", async ({ page }) => {
    await page.goto("/login")
    await page.evaluate(() => navigator.serviceWorker.ready)

    const cacheNames = await page.evaluate(() => caches.keys())
    expect(cacheNames.length).toBeGreaterThan(0)
    // No runtime cache: API responses are never stored.
    for (const name of cacheNames) {
      expect(name).toMatch(/precache/)
    }
  })
})
