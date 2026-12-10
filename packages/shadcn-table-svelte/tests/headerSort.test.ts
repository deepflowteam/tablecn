import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import ControlledStateDemo from '../src/ControlledStateDemo.svelte';

const menuItem = (name: string) => page.getByRole('menuitem', { name });
const headCell = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('thead th')].find(
    (th) => th.textContent?.trim() === name,
  )!;
const ariaSort = (name: string) => headCell(name).getAttribute('aria-sort');
const firstNames = () =>
  [...document.querySelectorAll('tbody tr')].map(
    (row) => row.querySelector('td')?.textContent?.trim() ?? '',
  );

describe('Svelte shadcn-table header sorting', () => {
  test('the header label opens the column menu and never sorts', async () => {
    render(ControlledStateDemo);
    await page.getByRole('button', { name: 'First name column menu' }).click();
    await expect.element(menuItem('Sort ascending')).toBeVisible();
    expect(ariaSort('First name')).toBe('none');
    await userEvent.keyboard('{Escape}');
    await expect.element(menuItem('Sort ascending')).not.toBeInTheDocument();
    // A Shift-click is no sort gesture either.
    await userEvent.click(
      page.getByRole('button', { name: 'First name column menu' }),
      { modifiers: ['Shift'] },
    );
    await expect.element(menuItem('Sort ascending')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(ariaSort('First name')).toBe('none');
    expect(firstNames()[0]).toBe('Row 1');
  });

  test('a menu sort stacks onto the other columns and replaces its own', async () => {
    render(ControlledStateDemo);
    await page.getByRole('button', { name: 'City column menu' }).click();
    await menuItem('Sort ascending').click();
    await expect.poll(() => ariaSort('City')).toBe('ascending');
    await page.getByRole('button', { name: 'First name column menu' }).click();
    await menuItem('Sort descending').click();
    await expect.poll(() => ariaSort('First name')).toBe('descending');
    expect(ariaSort('City')).toBe('ascending');
    // The same column replaces its own direction.
    await page.getByRole('button', { name: 'City column menu' }).click();
    await menuItem('Sort descending').click();
    await expect.poll(() => ariaSort('City')).toBe('descending');
    expect(ariaSort('First name')).toBe('descending');
  });
});
