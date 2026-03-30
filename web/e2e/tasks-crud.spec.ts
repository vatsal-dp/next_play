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

test('blocks create when title is only whitespace', async ({ page }) => {
  await gotoBoard(page);

  await page.getByTestId('new-task-button').click();
  const dialog = page.getByRole('dialog', { name: 'Create task' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Title').fill('   ');
  await dialog.getByRole('button', { name: 'Create task' }).click();

  await expect(dialog.getByText('Task title is required.')).toBeVisible();
  await expect(dialog).toBeVisible();
});

test('blocks create when title is shorter than 3 characters', async ({ page }) => {
  await gotoBoard(page);

  await page.getByTestId('new-task-button').click();
  const dialog = page.getByRole('dialog', { name: 'Create task' });
  await expect(dialog).toBeVisible();

  const titleInput = dialog.getByLabel('Title');
  const submitButton = dialog.getByRole('button', { name: 'Create task' });

  for (const value of ['a', 'ab']) {
    await titleInput.fill(value);
    await submitButton.click();
    await expect(dialog.getByText('Task title must be at least 3 characters.')).toBeVisible();
    await expect(dialog).toBeVisible();
  }
});

test('supports clearing due date while editing metadata', async ({ page }) => {
  await gotoBoard(page);

  const title = uniqueName('ClearDueDateTask');
  await createTask(page, {
    title,
    dueDate: '2031-05-17',
    status: 'todo',
    priority: 'normal',
  });

  const createdCard = taskInColumn(page, 'todo', title);
  await expect(createdCard.locator('time')).toHaveAttribute('dateTime', '2031-05-17');

  await editTask(page, title, {
    dueDate: null,
    priority: 'high',
    status: 'in_progress',
  });

  const updatedCard = taskInColumn(page, 'in_progress', title);
  await expect(updatedCard).toBeVisible();
  await expect(updatedCard.locator('time')).toHaveCount(0);
  await expect(updatedCard).toContainText('No due date');
  await expect(updatedCard).toContainText('high');
});

test('renders long unbroken titles without horizontal overflow', async ({ page }) => {
  await gotoBoard(page);

  const longUnbrokenTitle = `L${'o'.repeat(118)}x`;
  await createTask(page, {
    title: longUnbrokenTitle,
    status: 'todo',
    priority: 'normal',
  });

  const card = taskInColumn(page, 'todo', longUnbrokenTitle);
  await expect(card).toBeVisible();

  const titleOverflows = await card.locator('.task-title').evaluate((element) => {
    return element.scrollWidth > element.clientWidth + 1;
  });
  expect(titleOverflows).toBe(false);

  const columnOverflows = await page.getByTestId('column-todo').evaluate((element) => {
    return element.scrollWidth > element.clientWidth + 1;
  });
  expect(columnOverflows).toBe(false);
});
