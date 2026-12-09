import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
// The container needs its Tailwind overflow, or it grows with its columns and
// renders all of them.
import '../src/app.css';
import VirtualColumnsDemo, {
  virtualColumnCount,
} from '../src/VirtualColumnsDemo.svelte';

const tableElement = () => page.getByRole('table').element() as HTMLElement;
const container = () => tableElement().parentElement!;
const texts = (selector: string) =>
  [...tableElement().querySelectorAll(selector)].map(
    (cell) => cell.textContent?.trim() ?? '',
  );
const headerTexts = () =>
  texts('thead th').filter((text) => text.startsWith('Column '));
const firstRowTexts = () => texts('tbody tr:first-child td');

describe('Svelte shadcn-table column virtualization', () => {
  test('renders far fewer columns than the table has', async () => {
    render(VirtualColumnsDemo);
    await expect.poll(() => headerTexts().length).toBeGreaterThan(3);
    expect(headerTexts().length).toBeLessThan(virtualColumnCount / 4);
    expect(headerTexts()).toContain('Column 1');
    expect(headerTexts()).not.toContain(`Column ${virtualColumnCount}`);
    // Body and footer rows render the same columns as the head.
    const bodyTexts = firstRowTexts().filter(Boolean);
    expect(bodyTexts.length).toBe(headerTexts().length);
    expect(bodyTexts[0]).toBe('R1 C1');
    expect(texts('tfoot td').filter(Boolean).length).toBe(headerTexts().length);
    // The padding cells keep the full width scrollable.
    expect(container().scrollWidth).toBeGreaterThanOrEqual(
      virtualColumnCount * 140,
    );
  });

  test('brings later columns in on a scroll to the right', async () => {
    render(VirtualColumnsDemo);
    await expect.poll(() => headerTexts().length).toBeGreaterThan(3);
    container().scrollLeft = container().scrollWidth;
    const last = `Column ${virtualColumnCount}`;
    await expect.poll(headerTexts).toContain(last);
    // The pinned first column stays; the ones after it leave.
    expect(headerTexts()).toContain('Column 1');
    expect(headerTexts()).not.toContain('Column 2');
    expect(headerTexts().length).toBeLessThan(virtualColumnCount / 4);
    await expect.poll(firstRowTexts).toContain(`R1 C${virtualColumnCount}`);
    expect(texts('tfoot td')).toContain(`Footer ${virtualColumnCount}`);
    // The last column sits at the right edge of the scroll box.
    const lastHeader = [
      ...tableElement().querySelectorAll<HTMLElement>('thead th'),
    ].find((th) => th.textContent?.trim() === last)!;
    const box = container().getBoundingClientRect();
    expect(
      Math.abs(lastHeader.getBoundingClientRect().right - box.right),
    ).toBeLessThan(20);
  });

  test('lets an unpinned first column leave on a scroll', async () => {
    render(VirtualColumnsDemo, {
      options: { initialState: { columnPinning: { end: [], start: [] } } },
    });
    await expect.poll(() => headerTexts().length).toBeGreaterThan(3);
    container().scrollLeft = container().scrollWidth;
    await expect.poll(headerTexts).not.toContain('Column 1');
  });
});
