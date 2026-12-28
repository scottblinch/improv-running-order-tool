import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type FieldLabelProps = {
  icon: LucideIcon;
  htmlFor: string;
  children: ReactNode;
  className?: string;
};

export function FieldLabel({
  icon: Icon,
  htmlFor,
  children,
  className,
}: FieldLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('flex items-center gap-1.5 text-sm font-medium', className)}
    >
      <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      {children}
    </label>
  );
}
