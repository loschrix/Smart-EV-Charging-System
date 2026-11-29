import { expect, test } from '@playwright/test';

for (const path of ['/', '/energy', '/charging', '/reservations']) {
  test(`${path} fits the screen and keeps every control reachable`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);

    await page.getByRole('button', { name: /dark mode/ }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Przełącz na polski' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await page.getByRole('link', { name: 'Rezerwacje', exact: true }).click();
    await expect(page).toHaveURL(/reservations/);
  });
}
