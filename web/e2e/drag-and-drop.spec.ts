import { expect, test } from '@playwright/test';
import { createTask, dragTaskToColumn, gotoBoard, taskInColumn, uniqueName } from './fixtures/board';

test('moves task between columns using drag and drop', async ({ page }) => {
  await gotoBoard(page);

  const title = uniqueName('DragTask');
  await createTask(page, { title, status: 'todo' });
  await expect(taskInColumn(page, 'todo', title)).toBeVisible();

  await dragTaskToColumn(page, title, 'in_progress');
  await expect(taskInColumn(page, 'in_progress', title)).toBeVisible();
  await expect(page.locator('.toast-item', { hasText: 'Task moved.' }).first()).toBeVisible();

  await dragTaskToColumn(page, title, 'done');
  await expect(taskInColumn(page, 'done', title)).toBeVisible();
});
