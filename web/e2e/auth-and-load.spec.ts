import { expect, test } from '@playwright/test';
import { gotoBoard } from './fixtures/board';

test('@smoke boots anonymous session and renders board shell', async ({ page }) => {
  await gotoBoard(page);

  await expect(page.locator('section[aria-label="Task filters"]')).toBeVisible();
  await expect(page.getByTestId('column-todo')).toBeVisible();
  await expect(page.getByTestId('column-in_progress')).toBeVisible();
  await expect(page.getByTestId('column-in_review')).toBeVisible();
  await expect(page.getByTestId('column-done')).toBeVisible();
});
