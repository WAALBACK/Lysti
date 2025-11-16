// Simple React type definitions to avoid dependency issues

export interface ReactElement {
  type: any;
  props: any;
  key: string | number | null;
}

export interface ReactNode {
  [key: string]: any;
}

export interface DragEvent {
  preventDefault(): void;
  stopPropagation(): void;
  type: string;
  dataTransfer: {
    files: FileList;
  };
}

export interface ChangeEvent {
  preventDefault(): void;
  target: {
    files: FileList | null;
  };
}

export interface MouseEvent {
  preventDefault(): void;
  stopPropagation(): void;
}

// Mock React functions
export function useCallback<T extends (...args: any[]) => any>(
  callback: T,
  deps: any[]
): T {
  return callback;
}

export function useState<T>(
  initialState: T | (() => T)
): [T, (value: T | ((prev: T) => T)) => void] {
  let state = typeof initialState === 'function' ? (initialState as () => T)() : initialState;
  
  const setState = (value: T | ((prev: T) => T)) => {
    state = typeof value === 'function' ? (value as (prev: T) => T)(state) : value;
  };
  
  return [state, setState];
}

export function createElement(
  type: string | Function,
  props?: any,
  ...children: any[]
): ReactElement {
  return {
    type,
    props: { ...props, children },
    key: props?.key || null
  };
}