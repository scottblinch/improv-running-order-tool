// @vitest-environment jsdom

import '@/i18n';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DeleteShowDialog } from '@/components/layout/DeleteShowDialog';
import { ImportShowPasteDialog } from '@/components/layout/ImportShowPasteDialog';
import { PrivacyDialog } from '@/components/layout/PrivacyDialog';
import { ShowDetailsDialog } from '@/components/layout/ShowDetailsDialog';
import type { ShowDetails } from '@/types/app';

const noop = () => undefined;

const details = {
  showName: 'Friday Show',
  showDate: '2025-06-01',
  showVenue: 'Main Stage',
  showTime: '19:30',
};

function renderShowDetails(
  onOpenChange: (open: boolean) => void = noop,
  onConfirm: (next: ShowDetails) => void = noop,
) {
  render(
    <ShowDetailsDialog
      open
      onOpenChange={onOpenChange}
      details={details}
      showLabel="Friday Show"
      isLastShow={false}
      onConfirm={onConfirm}
      onDelete={noop}
    />,
  );
}

async function clickOutside() {
  // Radix starts listening for outside clicks one tick after opening.
  await new Promise((resolve) => setTimeout(resolve, 10));
  const overlay = document.querySelector('[data-slot="alert-dialog-overlay"]')!;
  fireEvent.pointerDown(overlay, { button: 0, pointerType: 'mouse' });
  fireEvent.click(overlay);
}

afterEach(cleanup);

describe('dialogs', () => {
  it('closes non-form dialogs on an outside click', async () => {
    const onOpenChange = vi.fn();
    render(<PrivacyDialog open onOpenChange={onOpenChange} />);
    await clickOutside();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps form dialogs open on an outside click but closes on Escape', async () => {
    const onDetailsChange = vi.fn();
    renderShowDetails(onDetailsChange);
    await clickOutside();
    expect(onDetailsChange).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDetailsChange).toHaveBeenCalledWith(false);
    cleanup();

    const onPasteChange = vi.fn();
    render(
      <ImportShowPasteDialog
        open
        onOpenChange={onPasteChange}
        onParsed={noop}
      />,
    );
    await clickOutside();
    expect(onPasteChange).not.toHaveBeenCalled();
  });

  it('exposes delete confirmations as alert dialogs', () => {
    render(
      <DeleteShowDialog open onOpenChange={noop} label="A" onConfirm={noop} />,
    );
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('keeps show details open with an error when the date is cleared', () => {
    const onConfirm = vi.fn();
    renderShowDetails(noop, onConfirm);
    const date = screen.getByLabelText<HTMLInputElement>('Show date');
    expect(date.value).toBe(details.showDate);

    fireEvent.change(date, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').id).toBe(
      date.getAttribute('aria-describedby'),
    );
    expect(document.activeElement).toBe(date);

    fireEvent.change(date, { target: { value: '2025-07-02' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onConfirm).toHaveBeenCalledWith({
      ...details,
      showDate: '2025-07-02',
    });
  });

  it('focuses and selects the first field when opened', () => {
    renderShowDetails();
    const name = screen.getByDisplayValue<HTMLInputElement>(details.showName);
    expect(document.activeElement).toBe(name);
    expect(name.selectionEnd).toBe(details.showName.length);
  });
});
