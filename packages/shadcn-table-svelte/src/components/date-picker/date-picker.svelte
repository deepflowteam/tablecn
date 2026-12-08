<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements';

  export type DatePickerType = 'date' | 'datetime' | 'time';

  export type RangeValue = [from: string, to: string];

  /** `typed` is a value keyed into an input; `picked` is a calendar day or the clear button. */
  export type DatePickerChangeSource = 'picked' | 'typed';

  export const defaultLabels = {
    clear: (name: string) => `Clear ${name}`,
    date: 'Date',
    dateRange: 'Date range',
    dateTime: 'Date and time',
    dateTimeRange: 'Date and time range',
    emptyEnd: '...',
    from: 'From',
    pickDateRange: 'Pick a date',
    pickDateTimeRange: 'Pick a date and time range',
    rangeJoin: ' - ',
    selectDate: 'Select date',
    selectDateTime: 'Select date and time',
    time: 'Time',
    to: 'To',
  };

  export type PickerLabels = typeof defaultLabels;

  export type DatePickerProps = Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'onchange'
  > & {
    disabled?: boolean;
    labels?: Partial<PickerLabels>;
    /** The largest value, in the value's own format. */
    max?: string;
    /** The smallest value, in the value's own format. */
    min?: string;
    onChange: (
      value: RangeValue | string,
      source: DatePickerChangeSource,
    ) => void;
    /** Called when a typed value is done: an input lost focus or took Enter. */
    onCommit?: () => void;
    /** Called when the calendar popup opens or closes. */
    onOpenChange?: (open: boolean) => void;
    /** Two ends, `value` a `[from, to]` pair. */
    range?: boolean;
    /** Seconds between the times a `datetime` or `time` input accepts. */
    step?: number;
    type: DatePickerType;
    /** `yyyy-mm-dd`, `yyyy-mm-ddThh:mm` or `hh:mm` by `type`; empty for none. */
    value: RangeValue | string;
  };

  const inputTypes = {
    date: 'date',
    datetime: 'datetime-local',
    time: 'time',
  } as const;

  // A four digit year keeps the native inputs from taking a fifth digit.
  const lastValues = {
    date: '9999-12-31',
    datetime: '9999-12-31T23:59',
    time: undefined,
  } as const;

  const datePart = (value: string) => value.slice(0, 10);
  const timePart = (value: string) => value.slice(11);
</script>

<script lang="ts">
  import { type DateValue, parseDate } from '@internationalized/date';
  import CalendarIcon from '@lucide/svelte/icons/calendar';
  import XIcon from '@lucide/svelte/icons/x';
  import { untrack } from 'svelte';
  import { cn } from '@/lib/utils';
  import { Button } from '@/components/ui/button';
  import { Calendar } from '@/components/ui/calendar';
  import * as InputGroup from '@/components/ui/input-group';
  import * as Popover from '@/components/ui/popover';
  import { RangeCalendar } from '@/components/ui/range-calendar';

  /**
   * A date, date and time or time picker over string values, single or a
   * range. The inputs are the browser's own; a date and a date range add a
   * calendar popup.
   */
  let {
    'aria-label': ariaLabel,
    class: className,
    disabled = false,
    labels: labelsProp,
    max,
    min,
    onChange,
    onCommit,
    onOpenChange,
    range = false,
    step,
    type,
    value,
    ...rest
  }: DatePickerProps = $props();

  const labels = $derived({ ...defaultLabels, ...labelsProp });
  const ends = $derived<RangeValue>(
    Array.isArray(value)
      ? [value[0] ?? '', value[1] ?? '']
      : [value ?? '', ''],
  );
  const hasValue = $derived(ends.some(Boolean));
  const name = $derived(
    type === 'time'
      ? labels.time
      : range
        ? type === 'datetime'
          ? labels.dateTimeRange
          : labels.dateRange
        : type === 'datetime'
          ? labels.dateTime
          : labels.date,
  );
  const pickerLabel = $derived(
    range
      ? type === 'datetime'
        ? labels.pickDateTimeRange
        : labels.pickDateRange
      : type === 'datetime'
        ? labels.selectDateTime
        : labels.selectDate,
  );

  let open = $state(false);
  const setOpen = (next: boolean) => {
    open = next;
    onOpenChange?.(next);
  };

  const toCalendarDate = (text: string): DateValue | undefined => {
    try {
      return text ? parseDate(datePart(text)) : undefined;
    } catch {
      return undefined;
    }
  };

  const typeEnd = (index: number, text: string) =>
    onChange(
      range ? (index === 0 ? [text, ends[1]] : [ends[0], text]) : text,
      'typed',
    );

  const clear = () => onChange(range ? ['', ''] : '', 'picked');

  const pickDay = (day: DateValue | undefined) => {
    if (!day) return;
    onChange(
      type === 'datetime'
        ? `${day.toString()}T${timePart(ends[0]) || '00:00'}`
        : day.toString(),
      'picked',
    );
    if (type === 'date') setOpen(false);
  };

  // The calendar holds a range with one end while the second is picked.
  let calendarRange = $state<{ end?: DateValue; start?: DateValue }>();
  $effect.pre(() => {
    const [from, to] = ends;
    untrack(() => {
      calendarRange =
        from && to
          ? { end: toCalendarDate(to), start: toCalendarDate(from) }
          : undefined;
    });
  });

  const pickRange = (next: { end?: DateValue; start?: DateValue }) => {
    if (!next?.start || !next.end) return;
    const withTime = (day: DateValue, index: number) =>
      type === 'datetime'
        ? `${day.toString()}T${timePart(ends[index]) || (index ? '23:59' : '00:00')}`
        : day.toString();
    onChange([withTime(next.start, 0), withTime(next.end, 1)], 'picked');
  };

  const summary = $derived(
    hasValue
      ? ends
          .map((end) => end.replace('T', ' ') || labels.emptyEnd)
          .join(labels.rangeJoin)
      : '',
  );
</script>

{#snippet input(index: number, label: string)}
  <InputGroup.Input
    aria-label={label}
    class="appearance-none [&::-webkit-calendar-picker-indicator]:hidden"
    {disabled}
    max={max ?? lastValues[type]}
    {min}
    onblur={() => onCommit?.()}
    oninput={(event) => typeEnd(index, event.currentTarget.value)}
    onkeydown={(event) => {
      if (event.key === 'Enter') onCommit?.();
    }}
    {step}
    type={inputTypes[type]}
    value={ends[index]}
  />
{/snippet}

{#snippet clearButton()}
  <!-- No room is kept for it: a date input is wide and the filter cell narrow. -->
  <InputGroup.Addon
    align="inline-end"
    class={hasValue && !disabled ? undefined : 'hidden'}
  >
    <InputGroup.Button
      aria-label={labels.clear(name)}
      onclick={clear}
      onmousedown={(event: MouseEvent) => event.preventDefault()}
      size="icon-xs"
    >
      <XIcon />
    </InputGroup.Button>
  </InputGroup.Addon>
{/snippet}

{#if range && type === 'time'}
  <div
    aria-label={ariaLabel}
    {...rest}
    class={cn('flex min-w-0 items-center gap-2', className)}
    data-slot="date-picker"
    role="group"
  >
    {#each [labels.from, labels.to] as label, index (index)}
      <InputGroup.Root class="min-w-0 flex-1">
        {@render input(index, label)}
      </InputGroup.Root>
    {/each}
    {@render clearButton()}
  </div>
{:else if range}
  <div
    aria-label={ariaLabel}
    {...rest}
    class={cn('flex min-w-0 items-center', className)}
    data-slot="date-picker"
    role="group"
  >
    <Popover.Root bind:open={() => open, setOpen}>
      <Popover.Trigger>
        {#snippet child({ props })}
          <Button
            {...props}
            class={cn(
              'min-w-0 flex-1 justify-start font-normal',
              !hasValue && 'text-muted-foreground',
            )}
            {disabled}
            variant="outline"
          >
            <CalendarIcon />
            <span class="truncate">{summary || pickerLabel}</span>
          </Button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content align="start" class="w-auto">
        <div class="grid grid-cols-2 gap-2">
          {#each [labels.from, labels.to] as label, index (index)}
            <InputGroup.Root>
              {@render input(index, label)}
            </InputGroup.Root>
          {/each}
        </div>
        <RangeCalendar
          class="p-0"
          maxValue={toCalendarDate(max ?? '')}
          minValue={toCalendarDate(min ?? '')}
          onValueChange={pickRange}
          bind:value={calendarRange as never}
        />
      </Popover.Content>
    </Popover.Root>
    {@render clearButton()}
  </div>
{:else}
  <InputGroup.Root {...rest} class={className} data-slot="date-picker">
    {@render input(0, ariaLabel ?? name)}
    {@render clearButton()}
    {#if type !== 'time'}
      <InputGroup.Addon align="inline-end">
        <Popover.Root bind:open={() => open, setOpen}>
          <Popover.Trigger>
            {#snippet child({ props })}
              <InputGroup.Button
                {...props}
                aria-label={pickerLabel}
                {disabled}
                size="icon-xs"
              >
                <CalendarIcon />
              </InputGroup.Button>
            {/snippet}
          </Popover.Trigger>
          <Popover.Content align="end" class="w-auto p-0">
            <Calendar
              maxValue={toCalendarDate(max ?? '')}
              minValue={toCalendarDate(min ?? '')}
              onValueChange={pickDay}
              type="single"
              value={toCalendarDate(ends[0])}
            />
          </Popover.Content>
        </Popover.Root>
      </InputGroup.Addon>
    {/if}
  </InputGroup.Root>
{/if}
