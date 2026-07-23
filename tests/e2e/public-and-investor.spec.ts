import { expect, test } from "@playwright/test";

test("public catalogue explains fractional crowdfunding", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Many contributors/i })).toBeVisible();
  await expect(page.getByText(/one-hectare reference cost is a campaign budget/i)).toBeVisible();
  await page.getByRole("link", { name: "Explore campaigns" }).first().click();
  await expect(page).toHaveURL(/\/campaigns/);
  await expect(page.getByRole("heading", { name: /Agricultural campaigns/i })).toBeVisible();
  await page
    .getByRole("article")
    .filter({ hasText: "Kaduna One-Hectare Maize" })
    .getByRole("link", { name: /Review campaign/i })
    .click();
  await expect(page.getByText(/Fractional contribution/i)).toBeVisible();
  await expect(page.getByLabel("Amount (NGN)")).toHaveValue("5000.00");
});

test("investor signs in and completes a mock contribution", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("investor@agrovest.local");
  await page.getByLabel("Password").fill("AgrovestDemo!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/portal\/investor/);
  await page.goto("/campaigns/one-hectare-kaduna-maize-2026");
  await page.getByLabel(/reviewed the campaign risks/i).check();
  await page.getByLabel(/consent to the current campaign agreement/i).check();
  await page.getByRole("button", { name: "Reserve contribution" }).click();
  await expect(page.getByText(/Reservation .* is active/i)).toBeVisible();
  await page.getByRole("button", { name: "Settle with mock payment" }).click();
  await expect(page.getByText(/Payment settled/i)).toBeVisible();
});

test("auditor role is visibly read-only", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("auditor@agrovest.local");
  await page.getByLabel("Password").fill("AgrovestDemo!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/portal\/auditor/);
  await expect(page.getByRole("heading", { name: /Trace significant actions/i })).toBeVisible();
  await expect(page.getByText(/Auditor access is read-only/i)).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(1);
});
