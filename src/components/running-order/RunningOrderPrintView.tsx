import { type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';

import {
  formatRunningOrderCastSuffix,
  formatRunningOrderSceneName,
} from '@/lib/format-running-order-print';
import { formatShowDateTime, formatShowPrintTitle } from '@/lib/show-date';
import { PRINT_LAYOUT, printEm } from '@/lib/print-layout';
import { useTranslation } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { Person, Scene } from '@/types/app';

type RunningOrderPrintViewProps = {
  scenes: Scene[];
  fontSizePx: number;
  preview?: boolean;
};

function PrintShowHeader({
  showName,
  showDate,
  showVenue,
  showTime,
}: {
  showName: string;
  showDate: string;
  showVenue: string;
  showTime: string;
}) {
  const venue = showVenue.trim();

  return (
    <header
      className="text-center"
      style={{ marginBottom: printEm(PRINT_LAYOUT.headerToLineupGapEm) }}
    >
      <h1
        className="font-bold tracking-wide uppercase underline"
        style={{ fontSize: printEm(PRINT_LAYOUT.showTitleSizeEm) }}
      >
        {formatShowPrintTitle(showName)}
      </h1>
      <p
        style={{
          marginTop: printEm(PRINT_LAYOUT.titleToDateGapEm),
          fontSize: printEm(PRINT_LAYOUT.dateSizeEm),
        }}
      >
        {formatShowDateTime(showDate, showTime)}
      </p>
      {venue ? (
        <p
          style={{
            marginTop: printEm(PRINT_LAYOUT.venueGapEm),
            fontSize: printEm(PRINT_LAYOUT.venueSizeEm),
          }}
        >
          {venue}
        </p>
      ) : null}
    </header>
  );
}

function RunningOrderPrintContent({
  scenes,
  showName,
  showDate,
  showVenue,
  showTime,
  persons,
}: {
  scenes: Scene[];
  showName: string;
  showDate: string;
  showVenue: string;
  showTime: string;
  persons: Person[];
}) {
  const { t } = useTranslation();

  if (scenes.length === 0) {
    return (
      <>
        <PrintShowHeader
          showName={showName}
          showDate={showDate}
          showVenue={showVenue}
          showTime={showTime}
        />
        <p
          className="text-center text-neutral-600"
          style={{ fontSize: printEm(PRINT_LAYOUT.emptyMessageSizeEm) }}
        >
          {t('print.noScenes')}
        </p>
      </>
    );
  }

  return (
    <>
      <PrintShowHeader
        showName={showName}
        showDate={showDate}
        showVenue={showVenue}
        showTime={showTime}
      />

      <ol aria-label={t('print.lineupList')}>
        {scenes.map((scene, index) => {
          const castSuffix = formatRunningOrderCastSuffix(persons, scene);
          const sceneName = formatRunningOrderSceneName(scene.name);

          return (
            <li
              key={scene.id}
              className="break-inside-avoid uppercase"
              style={{
                fontSize: printEm(PRINT_LAYOUT.sceneLineSizeEm),
                marginTop:
                  index > 0 ? printEm(PRINT_LAYOUT.sceneGapEm) : undefined,
              }}
            >
              <span className="font-bold">{sceneName}</span>
              {castSuffix ? (
                <>
                  <span aria-hidden> - </span>
                  <span className="font-normal">{castSuffix}</span>
                </>
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export function RunningOrderPrintView({
  scenes,
  fontSizePx,
  preview = false,
}: RunningOrderPrintViewProps) {
  const { t } = useTranslation();
  const persons = useAppStore((state) => state.persons);
  const showName = useAppStore((state) => state.showName);
  const showDate = useAppStore((state) => state.showDate);
  const showVenue = useAppStore((state) => state.showVenue);
  const showTime = useAppStore((state) => state.showTime);

  const contentStyle = {
    fontSize: `${fontSizePx}px`,
    ['--print-page-font-size' as string]: `${fontSizePx}px`,
  } as CSSProperties;

  const content = (
    <div
      className="print-fit-content text-left text-black"
      style={contentStyle}
    >
      <RunningOrderPrintContent
        scenes={scenes}
        showName={showName}
        showDate={showDate}
        showVenue={showVenue}
        showTime={showTime}
        persons={persons}
      />
    </div>
  );

  if (!preview) {
    return content;
  }

  return (
    <div
      role="region"
      aria-label={t('print.view')}
      // Focusable so the preview can be scrolled from the keyboard.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 focus-visible:-outline-offset-2"
    >
      <div className="print-preview-paper mx-auto bg-white shadow-md">
        {content}
      </div>
    </div>
  );
}

type RunningOrderPrintPortalProps = {
  scenes: Scene[];
  fontSizePx: number;
  printRootRef: RefObject<HTMLDivElement | null>;
};

export function RunningOrderPrintPortal({
  scenes,
  fontSizePx,
  printRootRef,
}: RunningOrderPrintPortalProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div id="print-root" ref={printRootRef} className="hidden print:block">
      <RunningOrderPrintView scenes={scenes} fontSizePx={fontSizePx} />
    </div>,
    document.body,
  );
}
