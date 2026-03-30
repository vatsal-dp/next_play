import { expect, test } from '@playwright/test';
import {
  createLabel,
  createTask,
  createTeamMember,
  editTask,
  gotoBoard,
  taskCardByTitle,
  taskInColumn,
  uniqueName,
} from './fixtures/board';

test('@smoke creates, edits, and persists a task with metadata', async ({ page }) => {
  await gotoBoard(page);

  const memberNameA = uniqueName('MemberA');
  const memberNameB = uniqueName('MemberB');
  const labelNameA = uniqueName('LabelA');
  const labelNameB = uniqueName('LabelB');
  await createTeamMember(page, memberNameA);
  await createTeamMember(page, memberNameB);
  await createLabel(page, labelNameA);
  await createLabel(page, labelNameB);

  const initialTitle = uniqueName('Task');
  const updatedTitle = uniqueName('UpdatedTask');

  await createTask(page, {
    title: initialTitle,
    description: 'Initial task description',
    priority: 'high',
    status: 'todo',
    dueDate: '2030-01-15',
    assignees: [memberNameA, memberNameB],
    labels: [labelNameA, labelNameB],
  });

  const createdCard = taskInColumn(page, 'todo', initialTitle);
  await expect(createdCard).toBeVisible();
  await expect(page.locator('.toast-item', { hasText: 'Task created.' }).first()).toBeVisible();
  await expect(createdCard).toContainText('high');
  await expect(createdCard.locator('time')).toHaveAttribute('dateTime', '2030-01-15');
  await expect(createdCard.locator('.avatar-dot')).toHaveCount(2);
  await expect(createdCard.locator('.task-label', { hasText: labelNameA })).toBeVisible();
  await expect(createdCard.locator('.task-label', { hasText: labelNameB })).toBeVisible();

  await editTask(page, initialTitle, {
    title: updatedTitle,
    description: 'Updated task description',
    priority: 'low',
    status: 'in_review',
    dueDate: '2030-02-20',
  });

  await expect(page.locator('.toast-item', { hasText: 'Task updated.' }).first()).toBeVisible();
  await expect(taskCardByTitle(page, initialTitle)).toHaveCount(0);
  const updatedCard = taskInColumn(page, 'in_review', updatedTitle);
  await expect(updatedCard).toBeVisible();
  await expect(updatedCard).toContainText('low');
  await expect(updatedCard).toContainText('Updated task description');
  await expect(updatedCard.locator('time')).toHaveAttribute('dateTime', '2030-02-20');

  await page.reload();
  await gotoBoard(page);

  const persistedCard = taskInColumn(page, 'in_review', updatedTitle);
  await expect(persistedCard).toBeVisible();
  await expect(persistedCard).toContainText('low');
  await expect(persistedCard).toContainText('Updated task description');
  await expect(persistedCard.locator('time')).toHaveAttribute('dateTime', '2030-02-20');
});
