import { expect, test } from '@playwright/test';
import { createLabel, createTeamMember, gotoBoard, uniqueName } from './fixtures/board';

test('creates team members and labels, then exposes them in task editor', async ({ page }) => {
  await gotoBoard(page);

  const memberName = uniqueName('Member');
  const labelName = uniqueName('Label');

  await createTeamMember(page, memberName);
  await createLabel(page, labelName);

  await page.getByTestId('new-task-button').click();
  const dialog = page.getByRole('dialog', { name: 'Create task' });
  await expect(dialog).toBeVisible();

  await expect(dialog.getByRole('group', { name: 'Assignees' }).getByRole('checkbox', { name: memberName })).toBeVisible();
  await expect(dialog.getByRole('group', { name: 'Labels' }).getByRole('checkbox', { name: labelName })).toBeVisible();

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});
