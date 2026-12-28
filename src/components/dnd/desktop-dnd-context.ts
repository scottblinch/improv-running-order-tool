import { createContext, use } from 'react';

export const DesktopDndContext = createContext(false);

export function useDesktopDndEnabled(): boolean {
  return use(DesktopDndContext);
}
