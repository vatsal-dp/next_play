import { expect, test } from '@playwright/test';
import { createTask, gotoBoard, taskCardByTitle, uniqueName } from './fixtures/board';

test('fresh browser context gets isolated guest dataset', async ({ browser, page }) => {
  await gotoBoard(page);
  const title = uniqueName('IsolationTask');
  await createTask(page, { title, status: 'todo' });
  await expect(taskCardByTitle(page, title)).toBeVisible();

  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();

  await gotoBoard(pageB);
  await expect(taskCardByTitle(pageB, title)).toHaveCount(0);

  await contextB.close();
});
