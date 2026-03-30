import { expect, test } from '@playwright/test';
import { createTask, getColumn, gotoBoard, uniqueName } from './fixtures/board';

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

test('shows status-specific empty-state guidance when the board is empty', async ({ page }) => {
  await page.route('**/rest/v1/tasks*', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
      return;
    }

    await route.continue();
  });

  await gotoBoard(page);

  await expect(getColumn(page, 'todo').getByText('No tasks yet')).toBeVisible();
  await expect(getColumn(page, 'todo').getByText('Create a new task to start planning your work.')).toBeVisible();

  await expect(getColumn(page, 'in_progress').getByText('No tasks in progress')).toBeVisible();
  await expect(getColumn(page, 'in_progress').getByText('Move tasks here once work starts.')).toBeVisible();

  await expect(getColumn(page, 'in_review').getByText('No tasks in review')).toBeVisible();
  await expect(getColumn(page, 'in_review').getByText('Move tasks here when work is ready for review.')).toBeVisible();

  await expect(getColumn(page, 'done').getByText('No completed tasks')).toBeVisible();
  await expect(getColumn(page, 'done').getByText('Move tasks here after work has been completed.')).toBeVisible();
});

test('keeps column scrolling independent from page scrolling on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  const createdAt = new Date().toISOString();
  const seededTasks = [
    ...Array.from({ length: 26 }, (_, index) => ({
      id: `scroll-todo-${index}`,
      title: `Todo task ${index + 1}`,
      description: null,
      status: 'todo',
      priority: 'normal',
      due_date: null,
      position: index + 1,
      created_at: createdAt,
      user_id: 'scroll-test-user',
    })),
    ...Array.from({ length: 4 }, (_, index) => ({
      id: `scroll-progress-${index}`,
      title: `In progress task ${index + 1}`,
      description: null,
      status: 'in_progress',
      priority: 'high',
      due_date: null,
      position: index + 1,
      created_at: createdAt,
      user_id: 'scroll-test-user',
    })),
    {
      id: 'scroll-review-1',
      title: 'In review task 1',
      description: null,
      status: 'in_review',
      priority: 'normal',
      due_date: null,
      position: 1,
      created_at: createdAt,
      user_id: 'scroll-test-user',
    },
    {
      id: 'scroll-done-1',
      title: 'Done task 1',
      description: null,
      status: 'done',
      priority: 'low',
      due_date: null,
      position: 1,
      created_at: createdAt,
      user_id: 'scroll-test-user',
    },
  ];

  await page.route('**/rest/v1/tasks*', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(seededTasks),
      });
      return;
    }

    await route.continue();
  });

  await gotoBoard(page);

  const todoScrollRegion = page.getByTestId('column-scroll-todo');
  const inProgressScrollRegion = page.getByTestId('column-scroll-in_progress');
  await expect(todoScrollRegion).toBeVisible();
  await expect(inProgressScrollRegion).toBeVisible();

  const todoCanScroll = await todoScrollRegion.evaluate((element) => {
    return element.scrollHeight > element.clientHeight + 20;
  });
  expect(todoCanScroll).toBe(true);

  const beforeWindowScroll = await page.evaluate(() => window.scrollY);
  const beforeInProgressScroll = await inProgressScrollRegion.evaluate((element) => element.scrollTop);

  await todoScrollRegion.hover();
  await page.mouse.wheel(0, 1800);

  await expect
    .poll(async () => {
      return await todoScrollRegion.evaluate((element) => element.scrollTop);
    })
    .toBeGreaterThan(0);

  const afterWindowScroll = await page.evaluate(() => window.scrollY);
  const afterInProgressScroll = await inProgressScrollRegion.evaluate((element) => element.scrollTop);

  expect(afterWindowScroll).toBe(beforeWindowScroll);
  expect(afterInProgressScroll).toBe(beforeInProgressScroll);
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

test('keeps details rail visible on desktop and toggleable on compact viewports', async ({ page }) => {
  await gotoBoard(page);

  const boardSummary = page.locator('aside[aria-label="Board summary"]');
  await expect(boardSummary).toBeVisible();

  await page.setViewportSize({ width: 960, height: 900 });

  const railToggle = page.getByTestId('rail-toggle-button');
  await expect(railToggle).toBeVisible();
  await expect(boardSummary).toBeHidden();

  await railToggle.click();
  await expect(boardSummary).toBeVisible();

  await railToggle.click();
  await expect(boardSummary).toBeHidden();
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
