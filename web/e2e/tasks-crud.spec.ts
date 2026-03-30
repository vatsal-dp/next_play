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

test('creates and edits a task with metadata', async ({ page }) => {
  await gotoBoard(page);

  const memberName = uniqueName('Member');
  const labelName = uniqueName('Label');
  await createTeamMember(page, memberName);
  await createLabel(page, labelName);

  const initialTitle = uniqueName('Task');
  const updatedTitle = uniqueName('UpdatedTask');

  await createTask(page, {
    title: initialTitle,
    description: 'Initial task description',
    priority: 'high',
    status: 'todo',
    dueDate: '2030-01-15',
    assignees: [memberName],
    labels: [labelName],
  });

  const createdCard = taskInColumn(page, 'todo', initialTitle);
  await expect(createdCard).toBeVisible();
  await expect(createdCard).toContainText('high');
  await expect(createdCard.locator('time')).toHaveAttribute('dateTime', '2030-01-15');

  await editTask(page, initialTitle, {
    title: updatedTitle,
    description: 'Updated task description',
    priority: 'low',
    status: 'in_review',
    dueDate: '2030-02-20',
  });

  await expect(taskCardByTitle(page, initialTitle)).toHaveCount(0);
  const updatedCard = taskInColumn(page, 'in_review', updatedTitle);
  await expect(updatedCard).toBeVisible();
  await expect(updatedCard).toContainText('low');
  await expect(updatedCard).toContainText('Updated task description');
  await expect(updatedCard.locator('time')).toHaveAttribute('dateTime', '2030-02-20');
});
