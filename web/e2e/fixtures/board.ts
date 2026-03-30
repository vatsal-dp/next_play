import { expect, type Locator, type Page } from '@playwright/test';

export type BoardStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'normal' | 'high';

type CreateTaskArgs = {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: BoardStatus;
  dueDate?: string;
  assignees?: string[];
  labels?: string[];
};

type EditTaskArgs = {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: BoardStatus;
  dueDate?: string | null;
};

export function uniqueName(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`;
}

export async function gotoBoard(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Task Command Board' })).toBeVisible();

  const newTaskButton = page.getByRole('button', { name: '+ New Task' });
  const guestErrorHeading = page.getByRole('heading', { name: 'Guest session failed' });
  await Promise.race([
    newTaskButton.waitFor({ state: 'visible', timeout: 30_000 }),
    guestErrorHeading.waitFor({ state: 'visible', timeout: 30_000 }),
  ]);

  if (await guestErrorHeading.isVisible().catch(() => false)) {
    const message = (await page.locator('.state-card.error p').first().textContent())?.trim();
    throw new Error(`Guest session failed: ${message ?? 'unknown error'}`);
  }

  await expect(newTaskButton).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Starting guest workspace...' })).toHaveCount(0, {
    timeout: 30_000,
  });
  await expect(guestErrorHeading).toHaveCount(0);

  const guestId = page.locator('.guest-chip strong');
  await expect
    .poll(
      async () => {
        if (await guestErrorHeading.isVisible().catch(() => false)) {
          const message = (await page.locator('.state-card.error p').first().textContent())?.trim();
          return `ERROR:${message ?? 'unknown auth error'}`;
        }

        const value = (await guestId.textContent())?.trim() ?? '';
        return value && value !== 'pending' ? 'READY' : 'PENDING';
      },
      {
        timeout: 30_000,
      },
    )
    .toBe('READY');
}

export function getColumn(page: Page, status: BoardStatus): Locator {
  return page.getByTestId(`column-${status}`);
}

export function taskInColumn(page: Page, status: BoardStatus, title: string): Locator {
  return getColumn(page, status).getByTestId('task-card').filter({ hasText: title }).first();
}

export function taskCardByTitle(page: Page, title: string): Locator {
  return page.getByTestId('task-card').filter({ hasText: title }).first();
}

export async function createTeamMember(page: Page, name: string): Promise<void> {
  const panel = page.locator('.team-panel', {
    has: page.getByRole('heading', { name: 'Team members' }),
  });
  const success = page.getByLabel('Assignee filter').locator('option', { hasText: name });
  const errorText = panel.locator('.team-error').first();

  await panel.getByPlaceholder('Add member').fill(name);
  await panel.getByRole('button', { name: 'Add' }).click();

  const startedAt = Date.now();
  while (Date.now() - startedAt < 30_000) {
    if ((await success.count()) > 0) {
      return;
    }

    const hasError = (await errorText.count()) > 0;
    if (hasError) {
      const message = (await errorText.textContent({ timeout: 500 }).catch(() => null))?.trim();
      if (message) {
        throw new Error(`Failed to create team member "${name}": ${message}`);
      }
    }

    await page.waitForTimeout(250);
  }

  throw new Error(`Timed out waiting for team member "${name}" to appear in assignee filter.`);
}

export async function createLabel(page: Page, name: string): Promise<void> {
  const panel = page.locator('.team-panel', {
    has: page.getByRole('heading', { name: 'Labels' }),
  });
  const success = page.getByLabel('Label filter').locator('option', { hasText: name });
  const errorText = panel.locator('.team-error').first();

  await panel.getByPlaceholder('Add label').fill(name);
  await panel.getByRole('button', { name: 'Add' }).click();

  const startedAt = Date.now();
  while (Date.now() - startedAt < 30_000) {
    if ((await success.count()) > 0) {
      return;
    }

    const hasError = (await errorText.count()) > 0;
    if (hasError) {
      const message = (await errorText.textContent({ timeout: 500 }).catch(() => null))?.trim();
      if (message) {
        throw new Error(`Failed to create label "${name}": ${message}`);
      }
    }

    await page.waitForTimeout(250);
  }

  throw new Error(`Timed out waiting for label "${name}" to appear in label filter.`);
}

export async function createTask(page: Page, args: CreateTaskArgs): Promise<void> {
  await page.getByTestId('new-task-button').click();
  const dialog = page.getByRole('dialog', { name: 'Create task' });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(50);

  await dialog.getByLabel('Title').fill(args.title);

  if (args.description !== undefined) {
    await dialog.getByLabel('Description').fill(args.description);
  }

  if (args.priority !== undefined) {
    await dialog.getByLabel('Priority').selectOption(args.priority);
  }

  if (args.status !== undefined) {
    await dialog.getByLabel('Status').selectOption(args.status);
  }

  if (args.dueDate !== undefined) {
    await dialog.getByLabel('Due date').fill(args.dueDate);
  }

  if (args.assignees && args.assignees.length > 0) {
    const group = dialog.getByRole('group', { name: 'Assignees' });
    for (const assignee of args.assignees) {
      const checkbox = group.getByRole('checkbox', { name: assignee });
      await checkbox.scrollIntoViewIfNeeded();
      await checkbox.check();
    }
  }

  if (args.labels && args.labels.length > 0) {
    const group = dialog.getByRole('group', { name: 'Labels' });
    for (const label of args.labels) {
      const checkbox = group.getByRole('checkbox', { name: label });
      await checkbox.scrollIntoViewIfNeeded();
      await checkbox.check();
    }
  }

  await dialog.getByRole('button', { name: 'Create task' }).click();
  await expect(dialog).toBeHidden();
}

export async function editTask(page: Page, currentTitle: string, args: EditTaskArgs): Promise<void> {
  const task = taskCardByTitle(page, currentTitle);
  await expect(task).toBeVisible();
  await task.getByRole('button', { name: 'Edit' }).click();

  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(50);

  if (args.title !== undefined) {
    await dialog.getByLabel('Title').fill(args.title);
  }

  if (args.description !== undefined) {
    await dialog.getByLabel('Description').fill(args.description);
  }

  if (args.priority !== undefined) {
    await dialog.getByLabel('Priority').selectOption(args.priority);
  }

  if (args.status !== undefined) {
    await dialog.getByLabel('Status').selectOption(args.status);
  }

  if (args.dueDate !== undefined) {
    const dueDateInput = dialog.getByLabel('Due date');
    if (args.dueDate === null) {
      await dueDateInput.fill('');
    } else {
      await dueDateInput.fill(args.dueDate);
    }
  }

  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog).toBeHidden();
}

export async function dragTaskToColumn(page: Page, taskTitle: string, targetStatus: BoardStatus): Promise<void> {
  const card = taskCardByTitle(page, taskTitle);
  await expect(card).toBeVisible();

  const handle = card.getByRole('button', { name: 'Drag task' });
  const target = getColumn(page, targetStatus);

  const handleBox = await handle.boundingBox();
  const targetBox = await target.boundingBox();

  if (!handleBox || !targetBox) {
    throw new Error('Could not resolve drag/drop coordinates.');
  }

  const startX = handleBox.x + handleBox.width / 2;
  const startY = handleBox.y + handleBox.height / 2;
  const targetX = targetBox.x + targetBox.width / 2;
  const targetY = targetBox.y + Math.min(targetBox.height - 30, 120);

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 12, startY + 12, { steps: 8 });
  await page.mouse.move(targetX, targetY, { steps: 20 });
  await page.mouse.up();
}

export async function applyFilters(
  page: Page,
  filters: {
    search?: string;
    priority?: 'all' | TaskPriority;
    assignee?: string;
    label?: string;
  },
): Promise<void> {
  const bar = page.getByRole('region', { name: 'Task filters' });

  if (filters.search !== undefined) {
    await bar.getByLabel('Search tasks').fill(filters.search);
  }

  if (filters.priority !== undefined) {
    await bar.getByLabel('Priority filter').selectOption(filters.priority);
  }

  if (filters.assignee !== undefined) {
    await bar.getByLabel('Assignee filter').selectOption({ label: filters.assignee });
  }

  if (filters.label !== undefined) {
    await bar.getByLabel('Label filter').selectOption({ label: filters.label });
  }
}

export async function resetFilters(page: Page): Promise<void> {
  await page.getByRole('region', { name: 'Task filters' }).getByRole('button', { name: 'Reset' }).click();
}
