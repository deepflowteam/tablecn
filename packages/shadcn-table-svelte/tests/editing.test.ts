import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import EditingDemo from '../src/EditingDemo.svelte';

const tableElement = () => document.querySelector<HTMLTableElement>('table')!;
const bodyRows = () => [
  ...tableElement().querySelectorAll<HTMLTableRowElement>(
    'tbody tr[data-index]',
  ),
];
const headerTexts = () =>
  [...tableElement().querySelectorAll('thead th')].map(
    (th) => th.textContent?.trim() ?? '',
  );
/** The body cell of a row under the header with this text. */
const cellOf = (rowIndex: number, header: string) =>
  bodyRows()[rowIndex]?.querySelectorAll<HTMLTableCellElement>('td')[
    headerTexts().findIndex((text) => text.startsWith(header))
  ];
const cellText = (rowIndex: number, header: string) =>
  cellOf(rowIndex, header)?.textContent?.trim();
const inputOf = (rowIndex: number, header: string) =>
  cellOf(rowIndex, header)?.querySelector<HTMLInputElement>('input') ?? null;
const rowButton = (rowIndex: number, name: string) =>
  page.elementLocator(bodyRows()[rowIndex]!).getByRole('button', { name });
const log = () => page.getByTestId('editing-log');
const dialog = () => page.getByRole('dialog');
const dialogCount = () => document.querySelectorAll('[role="dialog"]').length;

describe('Svelte shadcn-table editing', () => {
  test('modal: edits a row in a dialog and saves it', async () => {
    render(EditingDemo, { mode: 'modal' });
    await rowButton(0, 'Edit').click();
    await expect.element(dialog()).toBeVisible();
    await expect
      .element(dialog().getByRole('heading', { name: 'Edit' }))
      .toBeVisible();
    const firstName = dialog().getByLabelText('First name');
    await expect.element(firstName).toHaveValue('Ada');
    await expect
      .element(dialog().getByLabelText('Last name'))
      .toHaveValue('Lovelace');
    // A column with `enableEditing: false` shows a disabled field.
    await expect.element(dialog().getByLabelText('City')).toBeDisabled();
    await firstName.fill('Zelda');
    await dialog().getByRole('button', { name: 'Save' }).click();
    await expect.poll(dialogCount).toBe(0);
    expect(cellText(0, 'First name')).toBe('Zelda');
    await expect.element(log()).toHaveTextContent('saved Zelda Lovelace');
  });

  test('modal: Escape cancels the edit', async () => {
    render(EditingDemo, { mode: 'modal' });
    await rowButton(0, 'Edit').click();
    await dialog().getByLabelText('First name').fill('Zelda');
    await userEvent.keyboard('{Escape}');
    await expect.poll(dialogCount).toBe(0);
    expect(cellText(0, 'First name')).toBe('Ada');
    await expect.element(log()).toHaveTextContent('cancelled Ada');
    // The cancelled value is gone when the row opens again.
    await rowButton(0, 'Edit').click();
    await expect
      .element(dialog().getByLabelText('First name'))
      .toHaveValue('Ada');
  });

  test('modal: the Cancel button cancels the edit', async () => {
    render(EditingDemo, { mode: 'modal' });
    await rowButton(0, 'Edit').click();
    await dialog().getByLabelText('First name').fill('Zelda');
    await dialog().getByRole('button', { name: 'Cancel' }).click();
    await expect.poll(dialogCount).toBe(0);
    expect(cellText(0, 'First name')).toBe('Ada');
    await expect.element(log()).toHaveTextContent('cancelled Ada');
  });

  test('modal: shows a validation error and stays open', async () => {
    render(EditingDemo, { mode: 'modal' });
    await rowButton(0, 'Edit').click();
    const firstName = dialog().getByLabelText('First name');
    await firstName.fill('');
    await dialog().getByRole('button', { name: 'Save' }).click();
    await expect
      .element(dialog().getByRole('alert'))
      .toHaveTextContent('First name is required');
    await expect.element(firstName).toHaveAttribute('aria-invalid', 'true');
    const alert = document.querySelector('[role="dialog"] [role="alert"]')!;
    await expect
      .element(firstName)
      .toHaveAttribute('aria-describedby', alert.id);
    expect(cellText(0, 'First name')).toBe('Ada');
    // A valid value saves and clears the error.
    await firstName.fill('Zelda');
    await dialog().getByRole('button', { name: 'Save' }).click();
    await expect.poll(dialogCount).toBe(0);
    expect(cellText(0, 'First name')).toBe('Zelda');
  });

  test('modal: renders custom dialog content with the internal fields', async () => {
    render(EditingDemo, { customDialog: true, mode: 'modal' });
    await rowButton(2, 'Edit').click();
    await expect
      .element(dialog().getByRole('heading', { name: 'Edit Alan' }))
      .toBeVisible();
    const custom = page.getByTestId('custom-dialog');
    await expect
      .element(custom.getByLabelText('First name'))
      .toHaveValue('Alan');
    await custom.getByLabelText('Last name').fill('Kay');
    await dialog().getByRole('button', { name: 'Save' }).click();
    await expect.poll(dialogCount).toBe(0);
    expect(cellText(2, 'Last name')).toBe('Kay');
  });

  test('row: edits a row in place, cancels and saves', async () => {
    render(EditingDemo, { mode: 'row' });
    expect(inputOf(0, 'First name')).toBeNull();
    await rowButton(0, 'Edit').click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('Ada');
    expect(inputOf(0, 'Last name')?.value).toBe('Lovelace');
    // Only the edited row has fields, and not in the read-only column.
    expect(inputOf(0, 'City')).toBeNull();
    expect(inputOf(2, 'First name')).toBeNull();
    expect(dialogCount()).toBe(0);

    await userEvent.fill(inputOf(0, 'First name')!, 'Zelda');
    await rowButton(0, 'Cancel').click();
    await expect.poll(() => inputOf(0, 'First name')).toBeNull();
    expect(cellText(0, 'First name')).toBe('Ada');
    await expect.element(log()).toHaveTextContent('cancelled Ada');

    await rowButton(0, 'Edit').click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('Ada');
    await userEvent.fill(inputOf(0, 'First name')!, 'Zelda');
    await rowButton(0, 'Save').click();
    await expect.poll(() => inputOf(0, 'First name')).toBeNull();
    expect(cellText(0, 'First name')).toBe('Zelda');
    await expect.element(log()).toHaveTextContent('saved Zelda Lovelace');
  });

  test('row: the row action menu starts the edit', async () => {
    render(EditingDemo, {
      mode: 'row',
      options: { renderRowActionMenuItems: () => ['Extra'] },
    });
    await rowButton(0, 'Row actions').click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('Ada');
    // The menu button gives way to Cancel and Save.
    await expect.element(rowButton(0, 'Save')).toBeVisible();
    expect(
      bodyRows()[0]!.querySelector('button[aria-label="Row actions"]'),
    ).toBeNull();
  });

  test('row: Enter commits the field', async () => {
    render(EditingDemo, { mode: 'row' });
    await rowButton(0, 'Edit').click();
    await expect.poll(() => inputOf(0, 'Last name')).not.toBeNull();
    const input = inputOf(0, 'Last name')!;
    await userEvent.fill(input, 'Byron');
    expect(document.activeElement).toBe(input);
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).not.toBe(input);
    // The row stays in edit mode until it is saved.
    expect(inputOf(0, 'Last name')).toBe(input);
    await rowButton(0, 'Save').click();
    await expect.poll(() => cellText(0, 'Last name')).toBe('Byron');
  });

  test('row: shows a validation error under the field', async () => {
    render(EditingDemo, { mode: 'row' });
    await rowButton(0, 'Edit').click();
    await expect.poll(() => inputOf(0, 'First name')).not.toBeNull();
    await userEvent.fill(inputOf(0, 'First name')!, '');
    await rowButton(0, 'Save').click();
    const cell = page.elementLocator(cellOf(0, 'First name')!);
    await expect
      .element(cell.getByRole('alert'))
      .toHaveTextContent('First name is required');
    expect(inputOf(0, 'First name')?.getAttribute('aria-invalid')).toBe('true');
  });

  test('row: edits a select column', async () => {
    render(EditingDemo, { mode: 'row' });
    await rowButton(0, 'Edit').click();
    const cell = () => page.elementLocator(cellOf(0, 'Department')!);
    await expect
      .element(cell().getByRole('combobox'))
      .toHaveTextContent('Design');
    await cell().getByRole('combobox').click();
    await page.getByRole('option', { name: 'Finance' }).click();
    await expect
      .element(cell().getByRole('combobox'))
      .toHaveTextContent('Finance');
    // Picking an option keeps the row in edit mode.
    expect(inputOf(0, 'First name')).not.toBeNull();
    await rowButton(0, 'Save').click();
    await expect.poll(() => cellText(0, 'Department')).toBe('Finance');
  });

  test('cell: double click edits a cell and Enter saves it', async () => {
    render(EditingDemo, { mode: 'cell' });
    // No edit buttons in cell mode.
    expect(headerTexts()).not.toContain('Actions');
    await userEvent.dblClick(cellOf(0, 'First name')!);
    await expect.poll(() => inputOf(0, 'First name')).not.toBeNull();
    const input = inputOf(0, 'First name')!;
    await expect.poll(() => document.activeElement).toBe(input);
    expect(input.value).toBe('Ada');
    // Only that cell is edited.
    expect(inputOf(0, 'Last name')).toBeNull();
    await userEvent.fill(input, 'Zelda');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => inputOf(0, 'First name')).toBeNull();
    expect(cellText(0, 'First name')).toBe('Zelda');
  });

  test('cell: leaving the field saves it', async () => {
    render(EditingDemo, { mode: 'cell' });
    await userEvent.dblClick(cellOf(3, 'Last name')!);
    await expect.poll(() => inputOf(3, 'Last name')).not.toBeNull();
    await userEvent.fill(inputOf(3, 'Last name')!, 'Stallman');
    await userEvent.click(cellOf(4, 'City')!);
    await expect.poll(() => inputOf(3, 'Last name')).toBeNull();
    expect(cellText(3, 'Last name')).toBe('Stallman');
  });

  test('cell: a column with editing off does not open', async () => {
    render(EditingDemo, { mode: 'cell' });
    await userEvent.dblClick(cellOf(0, 'City')!);
    await userEvent.dblClick(cellOf(0, 'Last name')!);
    await expect.poll(() => inputOf(0, 'Last name')).not.toBeNull();
    expect(inputOf(0, 'City')).toBeNull();
  });

  test('cell: edits a select column', async () => {
    render(EditingDemo, { mode: 'cell' });
    await userEvent.dblClick(cellOf(0, 'Department')!);
    const cell = () => page.elementLocator(cellOf(0, 'Department')!);
    await expect
      .element(cell().getByRole('combobox'))
      .toHaveTextContent('Design');
    await cell().getByRole('combobox').click();
    // The open menu takes the focus without closing the cell.
    await page.getByRole('option', { name: 'Support' }).click();
    await expect
      .element(cell().getByRole('combobox'))
      .toHaveTextContent('Support');
    await userEvent.click(cellOf(4, 'City')!);
    await expect
      .poll(() => cellOf(0, 'Department')?.querySelector('[role="combobox"]'))
      .toBeNull();
    expect(cellText(0, 'Department')).toBe('Support');
  });

  test('renders a column Edit slot instead of the field', async () => {
    render(EditingDemo, {
      mode: 'table',
      options: {
        columns: [
          {
            accessorKey: 'firstName',
            Edit: ({ cell }) => `editing ${cell.getValue<string>()}`,
            header: 'First name',
          },
          { accessorKey: 'lastName', header: 'Last name' },
        ],
      },
    });
    await expect.poll(() => cellText(0, 'First name')).toBe('editing Ada');
    expect(inputOf(0, 'First name')).toBeNull();
    expect(inputOf(0, 'Last name')).not.toBeNull();
  });

  test('disables Save while the table is saving', async () => {
    render(EditingDemo, {
      mode: 'row',
      options: { state: { isSaving: true } },
    });
    await rowButton(0, 'Edit').click();
    await expect.element(rowButton(0, 'Save')).toBeDisabled();
    await expect.element(rowButton(0, 'Cancel')).toBeEnabled();
    expect(
      bodyRows()[0]!.querySelector('button[aria-label="Save"] [role="status"]'),
    ).not.toBeNull();
  });

  test('table: every editable cell is a field and saves on blur', async () => {
    render(EditingDemo, { mode: 'table' });
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('Ada');
    expect(inputOf(9, 'Last name')).not.toBeNull();
    expect(inputOf(0, 'City')).toBeNull();
    expect(headerTexts()).not.toContain('Actions');
    await userEvent.fill(inputOf(0, 'First name')!, 'Zelda');
    await userEvent.click(inputOf(0, 'Last name')!);
    // The value is in the data: it comes back with the page.
    await page.getByRole('button', { name: 'Go to next page' }).click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('Alan');
    await page.getByRole('button', { name: 'Go to previous page' }).click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('Zelda');
  });

  test('creates a row in place', async () => {
    render(EditingDemo, { mode: 'row' });
    await page.getByRole('button', { name: 'Create new' }).click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('');
    expect(bodyRows().length).toBe(11);
    expect(inputOf(0, 'First name')?.placeholder).toBe('First name');
    expect(cellText(1, 'First name')).toBe('Ada');

    // An empty first name does not save.
    await rowButton(0, 'Save').click();
    await expect
      .element(page.elementLocator(cellOf(0, 'First name')!).getByRole('alert'))
      .toHaveTextContent('First name is required');

    await userEvent.fill(inputOf(0, 'First name')!, 'Edsger');
    await userEvent.fill(inputOf(0, 'Last name')!, 'Dijkstra');
    await rowButton(0, 'Save').click();
    await expect.element(log()).toHaveTextContent('created Edsger Dijkstra');
    await expect.poll(() => inputOf(0, 'First name')).toBeNull();
    expect(cellText(0, 'First name')).toBe('Edsger');
    expect(cellText(0, 'Last name')).toBe('Dijkstra');
    expect(cellText(1, 'First name')).toBe('Ada');
  });

  test('cancels a row created in place', async () => {
    render(EditingDemo, { mode: 'cell' });
    expect(headerTexts()).not.toContain('Actions');
    await page.getByRole('button', { name: 'Create new' }).click();
    await expect.poll(() => bodyRows().length).toBe(11);
    // The actions column comes with the creating row.
    expect(headerTexts()).toContain('Actions');
    await userEvent.fill(inputOf(0, 'First name')!, 'Edsger');
    await rowButton(0, 'Cancel').click();
    await expect.poll(() => bodyRows().length).toBe(10);
    expect(cellText(0, 'First name')).toBe('Ada');
    expect(headerTexts()).not.toContain('Actions');
    await expect.element(log()).toHaveTextContent('create cancelled');
  });

  test('places the creating row at the bottom', async () => {
    render(EditingDemo, {
      mode: 'row',
      options: { positionCreatingRow: 'bottom' },
    });
    await page.getByRole('button', { name: 'Create new' }).click();
    await expect.poll(() => bodyRows().length).toBe(11);
    expect(inputOf(10, 'First name')?.value).toBe('');
    expect(inputOf(0, 'First name')).toBeNull();
  });

  test('creates a row in a dialog', async () => {
    render(EditingDemo, { mode: 'modal' });
    await page.getByRole('button', { name: 'Create new' }).click();
    await expect.element(dialog()).toBeVisible();
    await expect.element(dialog().getByLabelText('First name')).toHaveValue('');
    expect(bodyRows().length).toBe(10);
    await dialog().getByLabelText('First name').fill('Edsger');
    await dialog().getByLabelText('Last name').fill('Dijkstra');
    await dialog().getByRole('button', { name: 'Save' }).click();
    await expect.poll(dialogCount).toBe(0);
    await expect.element(log()).toHaveTextContent('created Edsger Dijkstra');
    expect(cellText(0, 'First name')).toBe('Edsger');
  });

  test('Escape cancels a row created in a dialog', async () => {
    render(EditingDemo, { mode: 'modal' });
    await page.getByRole('button', { name: 'Create new' }).click();
    await dialog().getByLabelText('First name').fill('Edsger');
    await userEvent.keyboard('{Escape}');
    await expect.poll(dialogCount).toBe(0);
    await expect.element(log()).toHaveTextContent('create cancelled');
    expect(cellText(0, 'First name')).toBe('Ada');
    // The next creating row starts empty.
    await page.getByRole('button', { name: 'Create new' }).click();
    await expect.element(dialog().getByLabelText('First name')).toHaveValue('');
  });

  test('a row with editing off has no edit button', async () => {
    render(EditingDemo, { mode: 'row' });
    await expect.element(rowButton(0, 'Edit')).toBeVisible();
    expect(
      bodyRows()[1]!.querySelector('button[aria-label="Edit"]'),
    ).toBeNull();
    expect(
      bodyRows()[2]!.querySelector('button[aria-label="Edit"]'),
    ).not.toBeNull();
  });

  test('a row with editing off does not open in cell mode', async () => {
    render(EditingDemo, { mode: 'cell' });
    await userEvent.dblClick(cellOf(1, 'First name')!);
    await userEvent.dblClick(cellOf(2, 'First name')!);
    await expect.poll(() => inputOf(2, 'First name')).not.toBeNull();
    expect(inputOf(1, 'First name')).toBeNull();
  });

  test('a row with editing off shows text in table mode', async () => {
    render(EditingDemo, { mode: 'table' });
    await expect.poll(() => inputOf(0, 'First name')).not.toBeNull();
    expect(inputOf(1, 'First name')).toBeNull();
    expect(cellText(1, 'First name')).toBe('Grace');
  });

  test('edits and creates rows in a virtualized body', async () => {
    render(EditingDemo, {
      count: 500,
      mode: 'row',
      options: { enablePagination: false, enableRowVirtualization: true },
    });
    await expect.poll(() => bodyRows().length).toBeGreaterThan(5);
    expect(bodyRows().length).toBeLessThan(100);
    await rowButton(2, 'Edit').click();
    await expect.poll(() => inputOf(2, 'First name')?.value).toBe('Alan');
    await userEvent.fill(inputOf(2, 'First name')!, 'Zelda');
    await rowButton(2, 'Save').click();
    await expect.poll(() => inputOf(2, 'First name')).toBeNull();
    expect(cellText(2, 'First name')).toBe('Zelda');

    await page.getByRole('button', { name: 'Create new' }).click();
    await expect.poll(() => inputOf(0, 'First name')?.value).toBe('');
    await userEvent.fill(inputOf(0, 'First name')!, 'Edsger');
    await rowButton(0, 'Save').click();
    await expect.poll(() => cellText(0, 'First name')).toBe('Edsger');
    expect(cellText(3, 'First name')).toBe('Zelda');
  });
});
