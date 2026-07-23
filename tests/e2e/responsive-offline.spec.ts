import { expect, test } from "@playwright/test";

test("public pages remain usable at mobile size", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Many contributors/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore campaigns" }).first()).toBeVisible();
  expect(
    await page.locator("body").evaluate((body) => body.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);
});

test("farm manager can save a field record while offline", async ({ page, context }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("farm.manager@agrovest.local");
  await page.getByLabel("Password").fill("AgrovestDemo!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/portal\/farm/);
  await expect(page.locator("[data-field-log-hydrated='true']")).toBeVisible();
  await context.setOffline(true);
  await page.waitForFunction(() => navigator.onLine === false);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByText(/Offline · 0 records awaiting sync/i)).toBeVisible();
  await page.getByLabel("Activity").fill("Offline crop inspection");
  await page.getByLabel("Crop or livestock condition").fill("Healthy and on schedule");
  await page.getByLabel("Next action").fill("Repeat inspection tomorrow");
  await page.getByLabel("Completion percentage").fill("45");
  await page.getByRole("button", { name: "Save offline" }).click();
  await expect(
    page.getByText(/Saved securely on this device|Connection was interrupted.*queued safely/i),
  ).toBeVisible();
  await expect(page.getByText(/Offline · 1 record awaiting sync/i)).toBeVisible();
  await context.setOffline(false);
});
