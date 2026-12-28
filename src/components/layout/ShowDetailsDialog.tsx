import {
  CalendarIcon,
  Check,
  Clock,
  MapPin,
  Settings2,
  Tag,
  Trash2,
} from 'lucide-react';
import { type SubmitEvent, useId, useRef, useState } from 'react';

import { DeleteShowDialog } from '@/components/layout/DeleteShowDialog';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FieldLabel } from '@/components/shared/FieldLabel';
import { TitleWithIcon } from '@/components/shared/TitleWithIcon';
import { Input } from '@/components/ui/input';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useTranslation } from '@/i18n';
import { INPUT_LIMITS } from '@/lib/input-security';
import {
  formatShowDateTime,
  formatShowDisplayName,
  isIsoDateString,
} from '@/lib/show-date';
import type { ShowDetails } from '@/types/app';

export type ShowDetailsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  details: ShowDetails;
  showLabel: string;
  isLastShow: boolean;
  onConfirm: (details: ShowDetails) => void;
  onDelete: () => void;
};

type ShowDetailsFormProps = Omit<
  ShowDetailsDialogProps,
  'open' | 'onDelete' | 'showLabel' | 'isLastShow'
> & {
  onRequestDelete: () => void;
};

function ShowDetailsForm({
  details,
  onConfirm,
  onOpenChange,
  onRequestDelete,
}: ShowDetailsFormProps) {
  const { t } = useTranslation();
  const announceA11y = useA11yAnnounce();
  const nameId = useId();
  const venueId = useId();
  const timeId = useId();
  const dateId = useId();
  const dateErrorId = useId();
  const dateRef = useRef<HTMLInputElement>(null);
  const [showName, setShowName] = useState(details.showName);
  const [showVenue, setShowVenue] = useState(details.showVenue);
  const [showTime, setShowTime] = useState(details.showTime);
  const [showDate, setShowDate] = useState(details.showDate);
  const [dateError, setDateError] = useState<string | null>(null);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    // The native field can be cleared, or left on an impossible date.
    if (!isIsoDateString(showDate)) {
      setDateError(t('show.showDateRequired'));
      dateRef.current?.focus();
      return;
    }

    onConfirm({
      showName,
      showVenue,
      showTime,
      showDate,
    });
    announceA11y('a11y.updatedShowDetails', {
      name: formatShowDisplayName(showName),
      date: formatShowDateTime(showDate, showTime),
      venue: showVenue.trim() || t('show.noVenue'),
    });
    onOpenChange(false);
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col">
      <div className="max-h-[calc(90dvh-4.5rem)] overflow-y-auto px-4 pt-4 pb-3">
        <AlertDialogHeader className="pr-10 pb-4">
          <AlertDialogTitle>
            <TitleWithIcon icon={Settings2}>
              {t('show.detailsTitle')}
            </TitleWithIcon>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('show.detailsDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-2">
            <FieldLabel icon={Tag} htmlFor={nameId}>
              {t('show.showName')}
            </FieldLabel>
            <Input
              id={nameId}
              name="showName"
              value={showName}
              autoComplete="off"
              maxLength={INPUT_LIMITS.maxShowNameLength}
              placeholder={t('app.defaultShowName')}
              onChange={(event) => setShowName(event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <FieldLabel icon={MapPin} htmlFor={venueId}>
              {t('show.showVenue')}
            </FieldLabel>
            <Input
              id={venueId}
              name="showVenue"
              value={showVenue}
              autoComplete="off"
              maxLength={INPUT_LIMITS.maxShowVenueLength}
              placeholder={t('show.showVenuePlaceholder')}
              onChange={(event) => setShowVenue(event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <FieldLabel icon={CalendarIcon} htmlFor={dateId}>
              {t('show.showDate')}
            </FieldLabel>
            <Input
              ref={dateRef}
              id={dateId}
              name="showDate"
              type="date"
              value={showDate}
              max="9999-12-31"
              aria-required
              aria-invalid={dateError ? true : undefined}
              aria-describedby={dateError ? dateErrorId : undefined}
              onChange={(event) => {
                setShowDate(event.target.value);
                setDateError(null);
              }}
            />
            {dateError ? (
              <p
                id={dateErrorId}
                role="alert"
                className="text-sm text-destructive"
              >
                {dateError}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <FieldLabel icon={Clock} htmlFor={timeId}>
              {t('show.showTime')}
            </FieldLabel>
            <Input
              id={timeId}
              name="showTime"
              type="time"
              value={showTime}
              onChange={(event) => setShowTime(event.target.value)}
            />
          </div>
        </div>
      </div>

      <AlertDialogFooter className="mx-0 mb-0 shrink-0 flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="destructive"
          className="w-full sm:mr-auto sm:w-auto"
          onClick={onRequestDelete}
        >
          <Trash2 aria-hidden className="size-4" />
          {t('workspace.deleteShow')}
        </Button>
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <AlertDialogCancel type="button" className="mt-0">
            {t('common.cancel')}
          </AlertDialogCancel>
          <Button type="submit">
            <Check aria-hidden className="size-4" />
            {t('common.save')}
          </Button>
        </div>
      </AlertDialogFooter>
    </form>
  );
}

export function ShowDetailsDialog({
  open,
  onOpenChange,
  details,
  showLabel,
  isLastShow,
  onConfirm,
  onDelete,
}: ShowDetailsDialogProps) {
  const { t } = useTranslation();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const formKey = `${details.showName}|${details.showDate}|${details.showVenue}|${details.showTime}`;

  const handleDetailsOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) setDeleteOpen(false);
  };

  return (
    <>
      <AlertDialog
        open={open && !deleteOpen}
        onOpenChange={handleDetailsOpenChange}
      >
        <AlertDialogContent
          dismissOnOutsideClick={false}
          className="gap-0 overflow-hidden p-0 sm:max-w-md"
        >
          {open && !deleteOpen ? (
            <ShowDetailsForm
              key={formKey}
              details={details}
              onConfirm={onConfirm}
              onOpenChange={handleDetailsOpenChange}
              onRequestDelete={() => setDeleteOpen(true)}
            />
          ) : null}
        </AlertDialogContent>
      </AlertDialog>

      <DeleteShowDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        label={showLabel}
        description={
          isLastShow
            ? t('workspace.deleteLastDescription')
            : t('workspace.deleteDescription')
        }
        onConfirm={() => {
          onDelete();
          setDeleteOpen(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
