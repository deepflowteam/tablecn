import { beforeEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import { makePeople } from '../src/data';
import DraggingDemo from '../src/DraggingDemo.svelte';

const people = makePeople(20);

const tableElement = () => document.querySelector<HTMLTableElement>('table')!;
const bodyRows = () => [
  ...tableElement().querySelectorAll<HTMLTableRowElement>(
    'tbody tr[data-index]',
  ),
];
const headCell = (id: string) =>
  tableElement().querySelector<HTMLTableCellElement>(
    `thead th[data-flip-column="${id}"]`,
  )!;
const order = () => page.getByTestId('dragging-order');
const grouping = () => page.getByTestId('dragging-grouping');
const sorting = () => page.getByTestId('dragging-sorting');
/** The data columns, in the order the table shows them. */
const dataOrder = () =>
  (order().element().textContent ?? '')
    .split(',')
    .filter((id) => !id.startsWith('st-'));
const firstNames = () =>
  bodyRows().map((row) =>
    row.querySelector('td[data-flip-column="firstName"]')?.textContent?.trim(),
  );
const fullNames = () =>
  bodyRows().map((row) =>
    ['firstName', 'lastName']
      .map((id) =>
        row.querySelector(`td[data-flip-column="${id}"]`)?.textContent?.trim(),
      )
      .join(' '),
  );
const fullName = (index: number) =>
  `${people[index]!.firstName} ${people[index]!.lastName}`;
const grip = (element: Element) =>
  page.elementLocator(element).getByRole('button', { name: 'Move' });
const centreOf = (element: Element) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/** A finger from `source` to `target`, as the pointer events a touch sends. */
const touchDrag = async (source: Element, target: Element) => {
  const from = centreOf(source);
  const to = centreOf(target);
  const touch = (type: string, { x, y }: { x: number; y: number }) =>
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      isPrimary: true,
      pointerId: 7,
      pointerType: 'touch',
    });
  source.dispatchEvent(touch('pointerdown', from));
  for (const step of [0.25, 0.5, 0.75, 1]) {
    window.dispatchEvent(
      touch('pointermove', {
        x: from.x + (to.x - from.x) * step,
        y: from.y + (to.y - from.y) * step,
      }),
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  window.dispatchEvent(touch('pointerup', to));
};

describe('Svelte shadcn-table dragging', () => {
  // Wide enough for every column: a drag whose target scrolls into view
  // would start from whatever slid under the pointer.
  beforeEach(() => page.viewport(1280, 900));

  test('reorders a column by dragging its header', async () => {
    render(DraggingDemo, { variant: 'columns' });
    expect(dataOrder()).toEqual([
      'firstName',
      'lastName',
      'city',
      'department',
      'salary',
    ]);
    await userEvent.dragAndDrop(
      page.elementLocator(headCell('firstName')),
      page.elementLocator(headCell('department')),
    );
    await expect
      .poll(dataOrder)
      .toEqual(['lastName', 'city', 'department', 'firstName', 'salary']);
    // The body cells follow the header.
    expect(
      [...bodyRows()[0]!.querySelectorAll('td[data-flip-column]')].map((td) =>
        td.getAttribute('data-flip-column'),
      ),
    ).toEqual(order().element().textContent!.split(','));
    expect(tableElement().hasAttribute('data-flip-sliding')).toBe(false);
  });

  test('reorders a column by its drag handle', async () => {
    render(DraggingDemo, { variant: 'columns' });
    await userEvent.dragAndDrop(
      grip(headCell('salary')),
      page.elementLocator(headCell('lastName')),
    );
    await expect
      .poll(dataOrder)
      .toEqual(['firstName', 'salary', 'lastName', 'city', 'department']);
  });

  test('a column that takes no drop stays put', async () => {
    render(DraggingDemo, { variant: 'columns' });
    await userEvent.dragAndDrop(
      grip(headCell('firstName')),
      page.elementLocator(headCell('city')),
    );
    await expect.poll(() => grouping().element().textContent?.trim()).toBe('');
    expect(dataOrder()).toEqual([
      'firstName',
      'lastName',
      'city',
      'department',
      'salary',
    ]);
    expect(headCell('city').textContent).toContain('Fixed');
  });

  test('groups by a column dropped on the toolbar drop zone', async () => {
    render(DraggingDemo, { variant: 'columns' });
    expect(document.querySelector('[data-slot="st-toolbar-drop-zone"]')).toBe(
      null,
    );
    await userEvent.dragAndDrop(
      page.elementLocator(headCell('department')),
      page.elementLocator(
        document.querySelector('[data-slot="st-top-toolbar"]')!,
      ),
    );
    await expect
      .poll(() => grouping().element().textContent?.trim())
      .toBe('department');
    // One grouped row per department; the zone leaves with the drag.
    await expect.poll(() => bodyRows().length).toBe(4);
    expect(document.querySelector('[data-slot="st-toolbar-drop-zone"]')).toBe(
      null,
    );
  });

  test('reorders a column by touch', async () => {
    render(DraggingDemo, { variant: 'columns' });
    await touchDrag(
      headCell('firstName').querySelector('[aria-label="Move"]')!,
      headCell('lastName'),
    );
    await expect
      .poll(dataOrder)
      .toEqual(['lastName', 'firstName', 'city', 'department', 'salary']);
    expect(document.querySelector('[data-st-touch-ghost]')).toBeNull();
  });

  test('reorders columns by the drag handles in the columns menu', async () => {
    render(DraggingDemo, { variant: 'columns' });
    await page.getByRole('button', { name: 'Show/Hide columns' }).click();
    const menuRow = (id: string) =>
      document.querySelector<HTMLElement>(
        `[role="menu"] [data-column="${id}"]`,
      )!;
    await expect.poll(() => !!menuRow('salary')).toBe(true);
    // City takes no drop, so its row has a gap where the handle would be.
    expect(menuRow('city').querySelector('[aria-label="Move"]')).toBeNull();
    await userEvent.dragAndDrop(
      grip(menuRow('salary')),
      page.elementLocator(menuRow('firstName')),
    );
    await expect
      .poll(dataOrder)
      .toEqual(['salary', 'firstName', 'lastName', 'city', 'department']);
    // The moved column slides to its place and flashes.
    expect(headCell('salary').getAnimations().length).toBeGreaterThan(0);
    // The menu lists the columns in the new order, and the order resets.
    await expect
      .poll(() =>
        [...document.querySelectorAll('[role="menu"] [data-column]')]
          .map((row) => row.getAttribute('data-column'))
          .filter((id) => !id!.startsWith('st-')),
      )
      .toEqual(['salary', 'firstName', 'lastName', 'city', 'department']);
    await page.getByRole('button', { name: 'Reset order' }).click();
    await expect
      .poll(dataOrder)
      .toEqual(['firstName', 'lastName', 'city', 'department', 'salary']);
  });

  test('reorders sort rules by the drag handles in the sort popover', async () => {
    render(DraggingDemo, {
      options: {
        initialState: {
          sorting: [
            { desc: false, id: 'city' },
            { desc: true, id: 'salary' },
          ],
        },
      },
      variant: 'columns',
    });
    await expect
      .poll(() => sorting().element().textContent?.trim())
      .toBe('city:asc,salary:desc');
    await page.getByRole('button', { name: '2 sorts' }).click();
    const rule = (id: string) =>
      document.querySelector<HTMLElement>(`[data-sort-rule="${id}"]`)!;
    await expect.poll(() => !!rule('salary')).toBe(true);
    await userEvent.dragAndDrop(
      page.elementLocator(
        rule('salary').querySelector('[aria-label="Drag to reorder"]')!,
      ),
      page.elementLocator(rule('city')),
    );
    await expect
      .poll(() => sorting().element().textContent?.trim())
      .toBe('salary:desc,city:asc');
    // And back, by touch.
    await touchDrag(
      rule('city').querySelector('[aria-label="Drag to reorder"]')!,
      rule('salary'),
    );
    await expect
      .poll(() => sorting().element().textContent?.trim())
      .toBe('city:asc,salary:desc');
  });

  test('reorders a row by its drag handle', async () => {
    render(DraggingDemo, { variant: 'rows' });
    expect(fullNames().slice(0, 4)).toEqual([0, 1, 2, 3].map(fullName));
    await userEvent.dragAndDrop(
      grip(bodyRows()[0]!),
      page.elementLocator(bodyRows()[2]!),
    );
    await expect
      .poll(() => fullNames().slice(0, 4))
      .toEqual([1, 2, 0, 3].map(fullName));
    // The dropped row slides to its place and flashes.
    expect(
      bodyRows()[2]!.getAnimations({ subtree: true }).length,
    ).toBeGreaterThan(0);
    // The drag state is cleared: no row keeps the dashed outline.
    expect(
      bodyRows().some((row) =>
        row.querySelector('td')!.style.borderTop.includes('dashed'),
      ),
    ).toBe(false);
  });

  test('reorders a row by touch', async () => {
    render(DraggingDemo, { variant: 'rows' });
    await touchDrag(
      bodyRows()[3]!.querySelector('[aria-label="Move"]')!,
      bodyRows()[1]!,
    );
    await expect
      .poll(() => fullNames().slice(0, 4))
      .toEqual([0, 3, 1, 2].map(fullName));
  });

  test('a pinned row sticks and the rows around it still reorder', async () => {
    render(DraggingDemo, { variant: 'rows' });
    await page
      .elementLocator(bodyRows()[4]!)
      .getByRole('button', { name: 'Pin' })
      .click();
    await expect
      .poll(() => bodyRows()[4]!.hasAttribute('data-pinned'))
      .toBe(true);
    expect(getComputedStyle(bodyRows()[4]!).position).toBe('sticky');
    await userEvent.dragAndDrop(
      grip(bodyRows()[0]!),
      page.elementLocator(bodyRows()[1]!),
    );
    await expect
      .poll(() => fullNames().slice(0, 3))
      .toEqual([1, 0, 2].map(fullName));
    // The pinned row keeps its place and its pin; unpinning works after it.
    expect(fullNames()[4]).toBe(fullName(4));
    expect(bodyRows()[4]!.hasAttribute('data-pinned')).toBe(true);
    await page
      .elementLocator(bodyRows()[4]!)
      .getByRole('button', { name: 'Pin' })
      .click();
    await expect
      .poll(() => bodyRows()[4]!.hasAttribute('data-pinned'))
      .toBe(false);
  });

  test('a ranked global search clears the sort and gives it back', async () => {
    render(DraggingDemo, {
      options: { initialState: { sorting: [{ desc: true, id: 'salary' }] } },
      variant: 'columns',
    });
    await expect
      .poll(() => sorting().element().textContent?.trim())
      .toBe('salary:desc');
    const sortedFirst = firstNames()[0];
    await page.getByRole('button', { name: 'Show/Hide search' }).click();
    await page.getByRole('textbox', { name: 'Search' }).fill('Grace');
    await expect.poll(() => sorting().element().textContent?.trim()).toBe('');
    // Every row left matches, best match first.
    await expect.poll(() => firstNames()[0]).toBe('Grace');
    await page.getByRole('textbox', { name: 'Search' }).fill('');
    await expect
      .poll(() => sorting().element().textContent?.trim())
      .toBe('salary:desc');
    await expect.poll(() => firstNames()[0]).toBe(sortedFirst);
  });

  test('a client render leaves the view pending script inert', async () => {
    localStorage.setItem('st-view-test', '{"density":"compact"}');
    render(DraggingDemo, {
      options: { persistViewSettings: 'st-view-test' },
      variant: 'columns',
    });
    const root = document.querySelector('[data-slot="st-table-layout"]')!;
    const script = root.querySelector(':scope > script');
    expect(script?.textContent).toContain('data-st-view-pending');
    expect(root.hasAttribute('data-st-view-pending')).toBe(false);
    expect(root.hasAttribute('aria-busy')).toBe(false);
    // The stored view is applied, and aria-busy follows the pending mark the
    // script sets from server HTML.
    expect(tableElement().querySelector('td')!.className).toContain('h-10');
    root.setAttribute('aria-busy', 'true');
    root.setAttribute('data-st-view-pending', '');
    root.removeAttribute('data-st-view-pending');
    await expect.poll(() => root.hasAttribute('aria-busy')).toBe(false);
    localStorage.removeItem('st-view-test');
  });
});
