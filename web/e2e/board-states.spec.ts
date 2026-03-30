import { expect, test } from '@playwright/test';
import { createTask, gotoBoard, uniqueName } from './fixtures/board';

test('@smoke shows empty-state guidance for a fresh guest workspace', async ({ page }) => {
  await gotoBoard(page);

  await expect(page.getByTestId('column-todo').getByText('No tasks yet')).toBeVisible();
});

test('shows loading skeletons while tasks are being fetched', async ({ page }) => {
  await page.route('**/rest/v1/tasks*', async (route) => {
    if (route.request().method() === 'GET') {
      await page.waitForTimeout(1200);
    }
    await route.continue();
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Task Command Board' })).toBeVisible();
  await expect(page.locator('.skeleton-task').first()).toBeVisible();
  await expect(page.getByText('No tasks yet').first()).toBeVisible({ timeout: 30_000 });
});

test('shows task load errors and recovers on retry', async ({ page }) => {
  let failFirstTasksRequest = true;
  await page.route('**/rest/v1/tasks*', async (route) => {
    if (route.request().method() === 'GET' && failFirstTasksRequest) {
      failFirstTasksRequest = false;
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Injected tasks failure for E2E retry coverage.' }),
      });
      return;
    }

    await route.continue();
  });

  await gotoBoard(page);
  await expect(page.locator('.error-zone').first()).toBeVisible();

  await page.getByRole('button', { name: 'Retry' }).first().click();
  await expect(page.locator('.error-zone')).toHaveCount(0);
  await expect(page.getByTestId('column-todo').getByText('No tasks yet')).toBeVisible();
});

test('updates board summary metrics as tasks change state', async ({ page }) => {
  await gotoBoard(page);

  await createTask(page, {
    title: uniqueName('SummaryTodo'),
    status: 'todo',
    priority: 'normal',
  });
  await createTask(page, {
    title: uniqueName('SummaryDone'),
    status: 'done',
    priority: 'high',
  });

  const summary = page.locator('aside[aria-label="Board summary"]');
  await expect(summary.locator('li', { hasText: 'Total tasks' }).locator('strong')).toHaveText('2');
  await expect(summary.locator('li', { hasText: 'In progress' }).locator('strong')).toHaveText('0');
  await expect(summary.locator('li', { hasText: 'Completed' }).locator('strong')).toHaveText('1');
});
