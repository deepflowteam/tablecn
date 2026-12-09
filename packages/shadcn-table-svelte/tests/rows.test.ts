import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import { makePeople } from '../src/data';
import RowsDemo from '../src/RowsDemo.svelte';

const people = makePeople(100);

const tableElement = () => document.querySelector<HTMLTableElement>('table')!;
const bodyRows = () => [
  ...tableElement().querySelectorAll<HTMLTableRowElement>(
    'tbody tr[data-index]',
  ),
];
/** The text of every cell of one body row. */
const rowTexts = (row: Element) =>
  [...row.querySelectorAll('td')].map((td) => td.textContent?.trim() ?? '');
const headerTexts = () =>
  [...tableElement().querySelectorAll('thead th')].map(
    (th) => th.textContent?.trim() ?? '',
  );
/** The body cell of a row under the header with this text. */
const cellOf = (row: Element, header: string) =>
  row.querySelectorAll<HTMLTableCellElement>('td')[
    headerTexts().findIndex((text) => text.startsWith(header))
  ]!;
const text = (element: Element) =>
  element.textContent?.replace(/\s+/g, ' ').trim();
const rangeText = () =>
  document.querySelector('[data-slot="st-pagination-range"]')?.textContent;
const panels = () => document.querySelectorAll('[data-testid="detail-panel"]');
const log = () => page.getByTestId('rows-log');
const selected = () => page.getByTestId('rows-selected');
const menus = () => document.querySelectorAll('[role="menu"]').length;

describe('Svelte shadcn-table rows', () => {
  test('expands a row to its detail panel and collapses it', async () => {
    render(RowsDemo, { variant: 'detail' });
    expect(panels().length).toBe(0);
    const expand = page.getByRole('button', { name: 'Expand', exact: true });
    await expand.first().click();
    await expect.poll(() => panels().length).toBe(1);
    expect(panels()[0]!.textContent).toContain('Ada Lovelace');
    expect(panels()[0]!.textContent).toContain('Go in Design, Seoul');
    // The panel is the row after its own.
    const panelRow = panels()[0]!.closest('tr')!;
    expect(panelRow.previousElementSibling?.textContent).toContain('Lovelace');
    expect(panelRow.querySelector('td')!.colSpan).toBe(headerTexts().length);
    await expand.first().click();
    await expect.poll(() => panels().length).toBe(0);
  });

  test('expands and collapses every detail panel', async () => {
    render(RowsDemo, { variant: 'detail' });
    await page.getByRole('button', { name: 'Expand all' }).click();
    await expect.poll(() => panels().length).toBe(10);
    await page.getByRole('button', { name: 'Expand all' }).click();
    await expect.poll(() => panels().length).toBe(0);
  });

  test('numbers the rows across pages', async () => {
    render(RowsDemo, { variant: 'detail' });
    const numbers = () =>
      bodyRows()
        .filter((row) => !row.querySelector('[colspan]'))
        .map((row) => cellOf(row, '#').textContent?.trim());
    await expect
      .poll(numbers)
      .toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    await page.getByRole('button', { name: 'Go to next page' }).click();
    await expect.poll(() => numbers()[0]).toBe('11');
  });

  test('numbers the rows by their original index', async () => {
    render(RowsDemo, {
      options: {
        initialState: { sorting: [{ desc: true, id: 'salary' }] },
        rowNumberDisplayMode: 'original',
      },
      variant: 'detail',
    });
    const top = people.reduce((a, b) => (b.salary > a.salary ? b : a));
    await expect
      .poll(() => cellOf(bodyRows()[0]!, '#').textContent?.trim())
      .toBe(String(people.indexOf(top) + 1));
  });

  test('expands sub rows', async () => {
    render(RowsDemo, { variant: 'tree' });
    await expect.poll(() => bodyRows().length).toBe(5);
    await page
      .getByRole('button', { name: 'Expand', exact: true })
      .first()
      .click();
    await expect.poll(() => bodyRows().length).toBe(8);
    expect(rowTexts(bodyRows()[1]!)).toContain(people[10]!.lastName);
    // A sub row's button is indented by its depth; a leaf's is disabled.
    const buttons = () =>
      bodyRows().map(
        (row) => row.querySelector<HTMLButtonElement>('td button')!,
      );
    expect(buttons()[1]!.style.marginLeft).toBe('16px');
    expect(buttons()[2]!.disabled).toBe(true);
    await page.getByRole('button', { name: 'Expand all' }).click();
    // 5 managers, 15 reports, 5 reports of the first reports: two pages.
    await expect.poll(rangeText).toBe('1-10 of 25');
    await page.getByRole('button', { name: 'Expand all' }).click();
    await expect.poll(() => bodyRows().length).toBe(5);
  });

  test('groups rows, aggregates and expands a group', async () => {
    render(RowsDemo, { variant: 'grouping' });
    await expect.poll(() => bodyRows().length).toBe(4);
    const design = people.filter((p) => p.department === 'Design');
    const groupRow = () =>
      bodyRows().find((row) => row.textContent?.includes('Design'))!;
    expect(text(cellOf(groupRow(), 'Department'))).toBe(
      `Design (${design.length})`,
    );
    expect(cellOf(groupRow(), 'Salary').textContent?.trim()).toBe(
      `Total ${design
        .reduce((sum, p) => sum + p.salary, 0)
        .toLocaleString('en-US')}`,
    );
    // Other cells of a group row are empty.
    expect(cellOf(groupRow(), 'City').textContent?.trim()).toBe('');
    groupRow().querySelector<HTMLButtonElement>('td button')!.click();
    await expect.poll(() => bodyRows().length).toBe(10);
    expect(rowTexts(bodyRows()[1]!)).toContain(design[0]!.lastName);
    // A leaf row shows no aggregate.
    expect(cellOf(bodyRows()[1]!, 'Salary').textContent?.trim()).toBe(
      String(design[0]!.salary),
    );
  });

  test('pins a row sticky and unpins it', async () => {
    render(RowsDemo, { variant: 'pinning' });
    const third = () => bodyRows()[2]!;
    await page.getByRole('button', { name: 'Pin' }).nth(2).click();
    await expect.poll(() => third().getAttribute('data-pinned')).toBe('true');
    expect(getComputedStyle(third()).position).toBe('sticky');
    expect(third().style.top).toBe('0px');
    expect(third().style.bottom).toBe('0px');
    // A second pin stacks below the first.
    await page.getByRole('button', { name: 'Pin' }).nth(4).click();
    await expect
      .poll(() => bodyRows()[4]!.getAttribute('data-pinned'))
      .toBe('true');
    expect(bodyRows()[4]!.style.top).toBe('48px');
    expect(third().style.bottom).toBe('48px');
    third().querySelector<HTMLButtonElement>('td button')!.click();
    await expect.poll(() => third().getAttribute('data-pinned')).toBeNull();
    expect(getComputedStyle(third()).position).toBe('relative');
  });

  test('pins rows to the top and bottom bodies', async () => {
    render(RowsDemo, {
      options: { rowPinningDisplayMode: 'top-and-bottom' },
      variant: 'pinning',
    });
    const bodies = () => [...tableElement().querySelectorAll('tbody')];
    expect(bodies().length).toBe(1);
    // Every unpinned row has a top and a bottom button.
    const pinButtons = (row: Element) =>
      row.querySelector('td')!.querySelectorAll<HTMLButtonElement>('button');
    expect(pinButtons(bodyRows()[0]!).length).toBe(2);
    pinButtons(bodyRows()[2]!)[0]!.click();
    await expect.poll(() => bodies().length).toBe(2);
    expect(bodies()[0]!.textContent).toContain(people[2]!.lastName);
    expect(getComputedStyle(bodies()[0]!).position).toBe('sticky');
    expect(bodies()[1]!.querySelectorAll('tr').length).toBe(9);
    const center = () => [...bodies()[1]!.querySelectorAll('tr')];
    pinButtons(center()[0]!)[1]!.click();
    await expect.poll(() => bodies().length).toBe(3);
    expect(bodies()[2]!.textContent).toContain(people[0]!.lastName);
    // The pinned row's one button unpins it.
    bodies()[0]!.querySelector<HTMLButtonElement>('td button')!.click();
    await expect.poll(() => bodies().length).toBe(2);
    expect(bodies()[0]!.querySelectorAll('tr').length).toBe(9);
  });

  test('pins the selected rows', async () => {
    render(RowsDemo, {
      options: {
        enableRowSelection: true,
        rowPinningDisplayMode: 'select-sticky',
      },
      variant: 'pinning',
    });
    // No pin column in the select modes.
    expect(page.getByRole('button', { name: 'Pin' }).elements().length).toBe(0);
    await page
      .getByRole('checkbox', { name: 'Toggle select row' })
      .nth(1)
      .click();
    await expect
      .poll(() => bodyRows()[1]!.getAttribute('data-pinned'))
      .toBe('true');
    // The pinned row stays in the body on the next page.
    await page.getByRole('button', { name: 'Go to next page' }).click();
    await expect.poll(() => bodyRows().length).toBe(11);
    expect(rowTexts(bodyRows()[0]!)).toContain(people[1]!.lastName);
    await page
      .getByRole('checkbox', { name: 'Toggle select row' })
      .first()
      .click();
    await expect.poll(() => bodyRows().length).toBe(10);
  });

  test('opens the row action menu and runs an item', async () => {
    render(RowsDemo, { variant: 'actions' });
    // The actions column is last and pinned to the end.
    expect(headerTexts().at(-1)).toBe('Actions');
    const lastCell =
      bodyRows()[0]!.querySelector<HTMLElement>('td:last-child')!;
    expect(lastCell.getAttribute('data-pinned')).toBe('true');
    await page.getByRole('button', { name: 'Row Actions' }).nth(1).click();
    await page.getByRole('menuitem', { name: 'Send email' }).click();
    await expect.element(log()).toHaveTextContent('email Grace Torvalds');
    await expect.poll(menus).toBe(0);
  });

  test('works the row action menu from the keyboard', async () => {
    render(RowsDemo, { variant: 'actions' });
    const trigger = page.getByRole('button', { name: 'Row Actions' }).first();
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .element(page.getByRole('menuitem', { name: 'Send email' }))
      .toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect
      .element(page.getByRole('menuitem', { name: 'Log city' }))
      .toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(log()).toHaveTextContent('city Seoul');
    await expect.poll(menus).toBe(0);
    // Escape closes the menu and gives the button its focus back.
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(menus).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(menus).toBe(0);
    await expect.element(trigger).toHaveFocus();
  });

  test('puts the row actions column first', async () => {
    render(RowsDemo, {
      options: { positionActionsColumn: 'first' },
      variant: 'actions',
    });
    expect(headerTexts()[0]).toBe('Actions');
    expect(
      bodyRows()[0]!.querySelector('td')!.querySelector('button'),
    ).not.toBeNull();
  });

  test('renders custom row actions', async () => {
    render(RowsDemo, {
      options: {
        renderRowActionMenuItems: undefined,
        renderRowActions: ({ row }) => `#${row.index}`,
      },
      variant: 'actions',
    });
    await expect
      .poll(() => bodyRows()[3]!.querySelector('td:last-child')?.textContent)
      .toContain('#3');
  });

  test('opens the cell action menu on a right click', async () => {
    render(RowsDemo, { variant: 'actions' });
    const cell = cellOf(bodyRows()[1]!, 'City');
    await userEvent.click(cell, { button: 'right' });
    await expect
      .element(page.getByRole('menuitem', { name: 'Log value' }))
      .toBeVisible();
    // The action cell is outlined while its menu is open.
    expect(getComputedStyle(cell).outlineStyle).toBe('solid');
    await page.getByRole('menuitem', { name: 'Log value' }).click();
    await expect.element(log()).toHaveTextContent('value Austin');
    await expect.poll(menus).toBe(0);
  });

  test('works the cell action menu from the keyboard and copies', async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue();
    render(RowsDemo, { variant: 'actions' });
    const cell = cellOf(bodyRows()[0]!, 'Last name');
    cell.focus();
    cell.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    );
    await expect
      .element(page.getByRole('menuitem', { name: 'Copy' }))
      .toBeVisible();
    await userEvent.keyboard('{ArrowDown}');
    await expect
      .element(page.getByRole('menuitem', { name: 'Copy' }))
      .toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => writeText.mock.calls.at(-1)?.[0]).toBe('Lovelace');
    await expect.poll(menus).toBe(0);
    // Escape closes the menu and focus goes back to the cell.
    cell.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    );
    await expect.poll(menus).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(menus).toBe(0);
    await expect.poll(() => document.activeElement).toBe(cell);
    writeText.mockRestore();
  });

  test('copies a cell value on click', async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue();
    render(RowsDemo, { variant: 'detail' });
    const cell = cellOf(bodyRows()[0]!, 'City');
    const button = cell.querySelector<HTMLButtonElement>('button')!;
    expect(button.textContent?.trim()).toBe('Seoul');
    // Only the column that asks for it has the button.
    expect(cellOf(bodyRows()[0]!, 'Last name').querySelector('button')).toBe(
      null,
    );
    await userEvent.hover(button);
    await expect.element(page.getByText('Click to copy')).toBeVisible();
    await userEvent.click(button);
    expect(writeText).toHaveBeenCalledWith('Seoul');
    await expect.element(page.getByText('Copied to clipboard')).toBeVisible();
    writeText.mockRestore();
  });

  test('highlights the global filter match', async () => {
    render(RowsDemo, { variant: 'detail' });
    await page.getByRole('button', { name: 'Show/Hide search' }).click();
    await page.getByRole('textbox', { name: 'Search' }).fill('Nairo');
    const marks = () => [
      ...document.querySelectorAll('mark[data-slot="st-match-highlight"]'),
    ];
    await expect.poll(() => marks().length).toBe(10);
    expect(marks()[0]!.textContent).toBe('Nairo');
    // The cell still reads as its whole value.
    const note = marks()[0]!.closest('[role="note"]')!;
    expect(note.getAttribute('aria-label')).toBe('Nairobi');
    expect(note.textContent).toBe('Nairobi');
  });

  test('highlights a column filter match', async () => {
    render(RowsDemo, {
      options: {
        columnFilterDisplayMode: 'subheader',
        initialState: { showColumnFilters: true },
      },
      variant: 'pinning',
    });
    await page.getByRole('textbox', { name: 'Filter by City' }).fill('Tok');
    const marks = () => [
      ...document.querySelectorAll('mark[data-slot="st-match-highlight"]'),
    ];
    await expect.poll(() => marks().length).toBe(10);
    expect(marks().every((mark) => mark.textContent === 'Tok')).toBe(true);
    // Only the filtered column is marked.
    expect(
      marks().every(
        (mark) => mark.closest('td') === cellOf(mark.closest('tr')!, 'City'),
      ),
    ).toBe(true);
  });

  test('shows a tooltip over a cut off cell only', async () => {
    render(RowsDemo, {
      options: {
        data: [
          { ...people[0]!, lastName: 'A surname that is far too long to fit' },
        ],
        initialState: { columnSizing: { lastName: 80 } },
      },
      variant: 'pinning',
    });
    const row = bodyRows()[0]!;
    await userEvent.hover(cellOf(row, 'First name').querySelector('span')!);
    await userEvent.hover(cellOf(row, 'Last name').querySelector('span')!);
    await expect
      .poll(
        () =>
          document.querySelector('[data-slot="tooltip-content"]')
            ?.textContent ?? '',
        { timeout: 4000 },
      )
      .toContain('A surname that is far too long to fit');
    await userEvent.hover(cellOf(row, 'First name').querySelector('span')!);
    await expect
      .poll(() => document.querySelector('[data-slot="tooltip-content"]'))
      .toBeNull();
  });

  test('selects one row with radios', async () => {
    render(RowsDemo, { variant: 'radio' });
    const radios = page.getByRole('radio', { name: 'Toggle select row' });
    expect(radios.elements().length).toBe(10);
    // No select-all control without multi selection.
    expect(page.getByRole('checkbox').elements().length).toBe(0);
    await radios.first().click();
    await expect.element(selected()).toHaveTextContent('Ada');
    await expect.element(radios.first()).toBeChecked();
    await radios.nth(1).click();
    await expect.element(selected()).toHaveTextContent(/^Grace$/);
    await expect.element(radios.first()).not.toBeChecked();
    // A checked radio stays checked on a second click.
    await radios.nth(1).click();
    await expect.element(selected()).toHaveTextContent(/^Grace$/);
    // The radios are one group: an arrow key moves the selection.
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(selected()).toHaveTextContent(/^Alan$/);
    await expect.element(radios.nth(2)).toBeChecked();
  });

  test('paginates by page buttons', async () => {
    render(RowsDemo, { variant: 'pinning' });
    await expect.poll(rangeText).toBe('1-10 of 100');
    const current = () =>
      document.querySelector('[aria-current="page"]')?.textContent?.trim();
    expect(current()).toBe('1');
    expect(
      document.querySelectorAll('[data-slot="pagination-ellipsis"]').length,
    ).toBe(1);
    await page.getByRole('button', { name: 'Go to page 2' }).click();
    await expect.poll(rangeText).toBe('11-20 of 100');
    expect(current()).toBe('2');
    await page.getByRole('button', { name: 'Go to page 10' }).click();
    await expect.poll(rangeText).toBe('91-100 of 100');
    await expect
      .element(page.getByRole('button', { name: 'Go to next page' }))
      .toBeDisabled();
    await page.getByRole('button', { name: 'Go to first page' }).click();
    await expect.poll(rangeText).toBe('1-10 of 100');
    await expect
      .element(page.getByRole('button', { name: 'Go to previous page' }))
      .toBeDisabled();
  });

  test('paginates in compact mode and by page size', async () => {
    await page.viewport(1280, 800);
    render(RowsDemo, {
      options: { paginationDisplayMode: 'compact' },
      variant: 'pinning',
    });
    expect(document.querySelector('[aria-current="page"]')).toBeNull();
    await page.getByRole('button', { name: 'Go to next page' }).click();
    await expect.poll(rangeText).toBe('11-20 of 100');
    await page.getByRole('button', { name: 'Go to last page' }).click();
    await expect.poll(rangeText).toBe('91-100 of 100');
    await page.getByRole('button', { name: 'Go to first page' }).click();
    await page.getByRole('combobox', { name: 'Rows per page' }).click();
    await page.getByRole('option', { name: '25' }).click();
    await expect.poll(() => bodyRows().length).toBe(25);
    await expect.poll(rangeText).toBe('1-25 of 100');
  });

  test('picks the page size from a native select on a small screen', async () => {
    await page.viewport(414, 896);
    render(RowsDemo, {
      options: {
        stPaginationProps: {
          rowsPerPageOptions: [10, 20],
          showLastButton: false,
        },
      },
      variant: 'pinning',
    });
    const select = document.querySelector<HTMLSelectElement>(
      'select[aria-label="Rows per page"]',
    )!;
    expect([...select.options].map((option) => option.value)).toEqual([
      '10',
      '20',
    ]);
    expect(select.value).toBe('10');
    await page
      .getByRole('combobox', { name: 'Rows per page' })
      .selectOptions('20');
    await expect.poll(() => bodyRows().length).toBe(20);
    expect(
      page.getByRole('button', { name: 'Go to last page' }).elements().length,
    ).toBe(0);
  });

  test("places a virtual row's detail panel below it", async () => {
    render(RowsDemo, {
      options: { enablePagination: false, enableRowVirtualization: true },
      variant: 'detail',
    });
    const dataRow = (index: number) =>
      tableElement().querySelector<HTMLElement>(
        `tr[data-index="${index * 2}"]`,
      );
    const offset = (row: HTMLElement | null) =>
      Number(/translateY\((\d+)px\)/.exec(row?.style.transform ?? '')?.[1]);
    await expect.poll(() => offset(dataRow(1))).toBe(48);
    expect(tableElement().querySelectorAll('tbody tr').length).toBeLessThan(80);
    await page
      .getByRole('button', { name: 'Expand', exact: true })
      .first()
      .click();
    await expect.poll(() => panels().length).toBe(1);
    const panelRow = panels()[0]!.closest('tr')!;
    expect(panelRow.getAttribute('data-index')).toBe('1');
    expect(panelRow.style.top).toBe('48px');
    // The rows below move down by the panel's measured height.
    await expect
      .poll(() => offset(dataRow(1)))
      .toBe(48 + Math.round(panelRow.getBoundingClientRect().height));
  });

  test('keeps a sticky pinned row while a virtual body scrolls', async () => {
    render(RowsDemo, {
      options: { enablePagination: false, enableRowVirtualization: true },
      variant: 'pinning',
    });
    await expect.poll(() => bodyRows().length).toBeGreaterThan(5);
    const pinned = () =>
      tableElement().querySelector<HTMLElement>('tr[data-pinned]');
    await page.getByRole('button', { name: 'Pin' }).nth(2).click();
    await expect
      .poll(() => pinned()?.textContent)
      .toContain(people[2]!.lastName);
    expect(getComputedStyle(pinned()!).position).toBe('sticky');
    const container = tableElement().closest<HTMLElement>(
      '[data-slot="st-table-container"]',
    )!;
    container.scrollTop = container.scrollHeight;
    await expect
      .poll(() => tableElement().querySelector('tr[data-index="99"]'))
      .not.toBeNull();
    // Still rendered, and stuck right below the sticky head.
    expect(pinned()?.textContent).toContain(people[2]!.lastName);
    await expect
      .poll(() =>
        Math.round(
          pinned()!.getBoundingClientRect().top -
            tableElement().querySelector('thead')!.getBoundingClientRect()
              .bottom,
        ),
      )
      .toBeLessThanOrEqual(0);
    expect(pinned()!.getBoundingClientRect().bottom).toBeGreaterThan(
      container.getBoundingClientRect().top,
    );
  });
});
