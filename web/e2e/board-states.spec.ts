import { expect, test } from '@playwright/test';
import { createTask, gotoBoard, uniqueName } from './fixtures/board';

test('@smoke renders To Do column content state', async ({ page }) => {
  await gotoBoard(page);

  const todoColumn = page.getByTestId('column-todo');
  await expect(todoColumn).toBeVisible();
  await expect
    .poll(async () => {
      const emptyStateCount = await todoColumn.getByText('No tasks yet').count();
      const taskCardCount = await todoColumn.getByTestId('task-card').count();
      return emptyStateCount > 0 || taskCardCount > 0;
    })
    .toBe(true);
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
  await expect
    .poll(
      async () => {
        const noTasks = await page.getByText('No tasks yet').count();
        const taskCards = await page.getByTestId('task-card').count();
        return noTasks > 0 || taskCards > 0;
      },
      { timeout: 30_000 },
    )
    .toBe(true);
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
  await expect
    .poll(
      async () => {
        const noTasks = await page.getByText('No tasks yet').count();
        const taskCards = await page.getByTestId('task-card').count();
        return noTasks > 0 || taskCards > 0;
      },
      { timeout: 30_000 },
    )
    .toBe(true);
});

test('updates board summary metrics as tasks change state', async ({ page }) => {
  await gotoBoard(page);
  await expect(page.locator('.skeleton-task')).toHaveCount(0, { timeout: 30_000 });

  const summary = page.locator('aside[aria-label="Board summary"]');
  const totalCount = summary.locator('li', { hasText: 'Total tasks' }).locator('strong');
  const inProgressCount = summary.locator('li', { hasText: 'In progress' }).locator('strong');
  const completedCount = summary.locator('li', { hasText: 'Completed' }).locator('strong');
  const baselineTotal = Number((await totalCount.textContent())?.trim() ?? '0');
  const baselineInProgress = Number((await inProgressCount.textContent())?.trim() ?? '0');
  const baselineCompleted = Number((await completedCount.textContent())?.trim() ?? '0');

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

  await expect(totalCount).toHaveText(String(baselineTotal + 2));
  await expect(inProgressCount).toHaveText(String(baselineInProgress));
  await expect(completedCount).toHaveText(String(baselineCompleted + 1));
});
