import { type Page, expect, test } from '@playwright/test';

/** Stays inside the seven days the calendar shows. */
const inDays = (days: number) => {
  const date = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(date);
};

async function reserve(page: Page, days: number, time: string) {
  await page.goto('/reservations');
  await page.getByLabel('Charging station').selectOption({ label: 'LDN-01 · Kings Cross Hub' });
  await page.getByLabel('Date').fill(inDays(days));
  await page.getByLabel('Start time').selectOption(time);
  await page.getByLabel('Duration').selectOption({ label: '2 h' });
  await page.getByRole('button', { name: 'Reserve', exact: true }).click();
}

test('a driver reserves, sees and cancels a charging session', async ({ page }) => {
  await reserve(page, 3, '10:00');
  await expect(page.getByText('Reserved: Kings Cross Hub')).toBeVisible();

  // The message must not cover the controls in the header.
  await page.getByRole('button', { name: 'Switch to dark mode' }).click({ timeout: 2000 });
  await expect(page.locator('html')).toHaveClass(/dark/, { timeout: 1000 });

  const upcoming = page.getByRole('region', { name: 'Upcoming' });
  await expect(upcoming.getByText('Kings Cross Hub')).toBeVisible();
  const calendar = page.getByTestId('calendar');
  await expect(calendar.getByText('LDN-01 · yours')).toBeVisible();
  await expect(calendar.getByText('10:00 - 12:00')).toBeVisible();

  // It is stored in the database, not in the page.
  await page.reload();
  await expect(upcoming.getByText('Kings Cross Hub')).toBeVisible();

  await page.getByRole('button', { name: /^Cancel reservation/ }).click();
  await page.getByRole('button', { name: 'Yes, cancel it' }).click();
  await expect(page.getByText('Reservation cancelled')).toBeVisible();
  await expect(page.getByText('No upcoming reservations')).toBeVisible();
  await expect(calendar.getByText('LDN-01')).toHaveCount(0);
});

test('another driver cannot take a reserved slot', async ({ page, browser }) => {
  await reserve(page, 4, '10:00');
  await expect(page.getByText('Reserved: Kings Cross Hub')).toBeVisible();

  const context = await browser.newContext({ locale: 'en-GB' });
  const other = await context.newPage();
  await reserve(other, 4, '11:00');
  await expect(other.getByText(/already reserved at that time/)).toBeVisible();
  await expect(other.getByTestId('calendar').getByText('LDN-01 · taken')).toBeVisible();
  await expect(other.getByText('No upcoming reservations')).toBeVisible();
  await context.close();
});

test('the form rejects a start in the past', async ({ page }) => {
  await reserve(page, -1, '10:00');
  await expect(page.getByText('The start must be in the future')).toBeVisible();
});
