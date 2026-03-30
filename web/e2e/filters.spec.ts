import { expect, test } from '@playwright/test';
import {
  applyFilters,
  createLabel,
  createTask,
  createTeamMember,
  gotoBoard,
  resetFilters,
  taskCardByTitle,
  uniqueName,
} from './fixtures/board';

test('filters tasks by search, priority, assignee, and label', async ({ page }) => {
  await gotoBoard(page);

  const memberName = uniqueName('Member');
  const labelName = uniqueName('Label');
  await createTeamMember(page, memberName);
  await createLabel(page, labelName);

  const matchingTitle = uniqueName('AlphaTask');
  const otherTitle = uniqueName('BetaTask');

  await createTask(page, {
    title: matchingTitle,
    priority: 'high',
    assignees: [memberName],
    labels: [labelName],
  });

  await createTask(page, {
    title: otherTitle,
    priority: 'low',
  });

  await applyFilters(page, { search: matchingTitle });
  await expect(taskCardByTitle(page, matchingTitle)).toBeVisible();
  await expect(taskCardByTitle(page, otherTitle)).toHaveCount(0);

  await applyFilters(page, { search: '', priority: 'high' });
  await expect(taskCardByTitle(page, matchingTitle)).toBeVisible();
  await expect(taskCardByTitle(page, otherTitle)).toHaveCount(0);

  await applyFilters(page, { priority: 'all', assignee: memberName });
  await expect(taskCardByTitle(page, matchingTitle)).toBeVisible();
  await expect(taskCardByTitle(page, otherTitle)).toHaveCount(0);

  await applyFilters(page, { assignee: 'All assignees', label: labelName });
  await expect(taskCardByTitle(page, matchingTitle)).toBeVisible();
  await expect(taskCardByTitle(page, otherTitle)).toHaveCount(0);

  await resetFilters(page);
  await expect(taskCardByTitle(page, matchingTitle)).toBeVisible();
  await expect(taskCardByTitle(page, otherTitle)).toBeVisible();
});
