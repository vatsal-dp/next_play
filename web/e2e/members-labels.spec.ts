import { expect, test } from '@playwright/test';
import { createLabel, createTeamMember, gotoBoard, uniqueName } from './fixtures/board';

test('creates team members and labels, then exposes them in task editor', async ({ page }) => {
  await gotoBoard(page);

  const memberNameA = uniqueName('MemberA');
  const memberNameB = uniqueName('MemberB');
  const labelNameA = uniqueName('LabelA');
  const labelNameB = uniqueName('LabelB');

  await createTeamMember(page, memberNameA);
  await expect(page.locator('.toast-item', { hasText: 'Team member added.' }).first()).toBeVisible();
  await createTeamMember(page, memberNameB);
  await expect(page.locator('.toast-item', { hasText: 'Team member added.' }).first()).toBeVisible();

  await createLabel(page, labelNameA);
  await expect(page.locator('.toast-item', { hasText: 'Label added.' }).first()).toBeVisible();
  await createLabel(page, labelNameB);
  await expect(page.locator('.toast-item', { hasText: 'Label added.' }).first()).toBeVisible();

  await page.getByTestId('new-task-button').click();
  const dialog = page.getByRole('dialog', { name: 'Create task' });
  await expect(dialog).toBeVisible();

  const assigneeGroup = dialog.getByRole('group', { name: 'Assignees' });
  await expect(assigneeGroup.getByRole('checkbox', { name: memberNameA }).first()).toBeVisible();
  await expect(assigneeGroup.getByRole('checkbox', { name: memberNameB }).first()).toBeVisible();

  const labelsGroup = dialog.getByRole('group', { name: 'Labels' });
  await expect(labelsGroup.getByRole('checkbox', { name: labelNameA }).first()).toBeVisible();
  await expect(labelsGroup.getByRole('checkbox', { name: labelNameB }).first()).toBeVisible();

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});
