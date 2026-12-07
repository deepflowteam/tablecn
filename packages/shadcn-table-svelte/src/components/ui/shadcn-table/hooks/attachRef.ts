import { type ST_RefObject } from '@/components/ui/shadcn-table/types';

/**
 * An attachment that holds an element in a table ref while it is mounted. The
 * refs are plain objects the shared core reads, so `bind:this` to them would
 * be a binding to a non-reactive property.
 */
export const attachRef =
  <T extends Element>(ref: ST_RefObject<T | null>) =>
  (node: T) => {
    ref.current = node;
    return () => {
      if (ref.current === node) ref.current = null;
    };
  };
