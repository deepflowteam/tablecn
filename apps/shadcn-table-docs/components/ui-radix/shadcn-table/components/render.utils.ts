import {
  type ComponentType,
  createElement,
  isValidElement,
  type JSX,
  type ReactNode,
} from 'react';
import {
  flexRender as _flexRender,
  type Renderable,
} from '@tanstack/react-table';
import { type ST_IconProps } from '@/components/ui-radix/shadcn-table/types';

export const flexRender = _flexRender as (
  Comp: Renderable<never>,
  props: object,
) => JSX.Element | ReactNode;

/** `columnDef.icon`: an element renders as is, anything else as a component. */
export const renderColumnIcon = (
  icon: ReactNode | ComponentType<ST_IconProps>,
) => {
  if (icon == null || icon === false) return null;
  const className = 'size-3.5 shrink-0 opacity-70';
  if (
    typeof icon === 'function' ||
    (typeof icon === 'object' && !isValidElement(icon) && '$$typeof' in icon)
  ) {
    return createElement(icon as ComponentType<ST_IconProps>, {
      'aria-hidden': true,
      className,
    });
  }
  return icon as ReactNode;
};
