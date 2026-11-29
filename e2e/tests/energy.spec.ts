import { expect, test } from '@playwright/test';

test('the dashboard shows the energy mix of three days', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Charge when the grid is green' })).toBeVisible();
  for (const day of ['Today', 'Tomorrow', 'Day after tomorrow']) {
    await expect(page.getByRole('heading', { name: day, exact: true })).toBeVisible();
  }
  await expect(page.getByText('Cleanest', { exact: true })).toHaveCount(1);
  await expect(page.getByText(/^Partial: \d+ of 48 half hours$/)).toBeVisible();

  await page.getByRole('link', { name: 'See full energy mix' }).click();
  await expect(page.getByRole('row', { name: /^Wind/ })).toBeVisible();
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible();
});

test('the best window crosses midnight and can be reserved', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Find the best time' }).click();
  await page.getByText('4 h', { exact: true }).click();

  const result = page.getByTestId('best-window');
  await expect(result.getByText(/possible 4 h windows/)).toBeVisible();
  await expect(result.getByText('22:00')).toBeVisible();
  await expect(result.getByText('02:00')).toBeVisible();
  await expect(result.getByText('90%', { exact: true })).toBeVisible();

  await result.getByRole('link', { name: 'Reserve this window' }).click();
  await expect(page.getByLabel('Duration')).toHaveValue('4');
  await expect(page).toHaveURL(/start=.*duration=4/);
});
