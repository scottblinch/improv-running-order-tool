import { useId, useState } from 'react';

import { cn } from '@/lib/utils';
import { useTranslation } from '@/i18n';
import type { Person, PersonId } from '@/types/app';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type PersonAssignSelectProps = {
  label: string;
  persons: Person[];
  excludedPersonIds?: PersonId[];
  onAssign: (personId: PersonId) => void;
  describedBy?: string;
  inline?: boolean;
  /** Hides the “no performers” message when nobody else is needed. */
  isFilled?: boolean;
};

export function PersonAssignSelect({
  label,
  persons,
  excludedPersonIds = [],
  onAssign,
  describedBy,
  inline = false,
  isFilled = false,
}: PersonAssignSelectProps) {
  const { t } = useTranslation();
  const triggerId = useId();
  const [selectKey, setSelectKey] = useState(0);
  const available = persons.filter(
    (person) => !excludedPersonIds.includes(person.id),
  );

  if (available.length === 0) {
    if (isFilled) return null;

    return (
      <p className="text-sm text-muted-foreground">
        {t('lineup.noPerformersAvailable')}
      </p>
    );
  }

  return (
    <div className={cn(inline && 'md:inline-block md:min-w-36')}>
      <label htmlFor={triggerId} className="sr-only">
        {label}
      </label>
      <Select
        key={selectKey}
        onValueChange={(personId) => {
          onAssign(personId);
          setSelectKey((key) => key + 1);
        }}
      >
        <SelectTrigger
          id={triggerId}
          className={cn('w-full', inline && 'md:w-auto md:min-w-36')}
          aria-describedby={describedBy}
        >
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {available.map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {person.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
