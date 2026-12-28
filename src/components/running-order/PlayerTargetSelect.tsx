import { Users } from 'lucide-react';
import { useId } from 'react';

import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useTranslation } from '@/i18n';
import { castRoleLabelClasses } from '@/lib/cast-role-styles';
import { INPUT_LIMITS } from '@/lib/input-security';
import { cn } from '@/lib/utils';
import { countPresentPlayers } from '@/store/selectors';
import { useAppStore } from '@/store/useAppStore';
import type { Scene } from '@/types/app';

const UNLIMITED = 'unlimited';
const ALL_PLAY = 'all';
const TARGET_OPTIONS = Array.from(
  { length: INPUT_LIMITS.maxPlayersPerScene },
  (_, index) => String(index + 1),
);

type PlayerTargetSelectProps = {
  scene: Scene;
  /** Called instead of switching directly, so the caller can confirm first. */
  onSelectAllPlay: () => void;
};

export function PlayerTargetSelect({
  scene,
  onSelectAllPlay,
}: PlayerTargetSelectProps) {
  const { t } = useTranslation();
  const announceA11y = useA11yAnnounce();
  const triggerId = useId();
  const persons = useAppStore((state) => state.persons);
  const setPlayerTarget = useAppStore((state) => state.setPlayerTarget);
  const { isAllPlay, playerTarget } = scene;
  const presentCount = countPresentPlayers(persons, scene);

  const isOffTarget =
    !isAllPlay && playerTarget !== null && presentCount !== playerTarget;

  const value = isAllPlay ? ALL_PLAY : String(playerTarget ?? UNLIMITED);

  const handleValueChange = (next: string) => {
    if (next === ALL_PLAY) {
      onSelectAllPlay();
      return;
    }

    setPlayerTarget(scene.id, next === UNLIMITED ? null : Number(next));
    if (isAllPlay) announceA11y('a11y.removedAllPlay', { scene: scene.name });
  };

  const renderValue = () => {
    if (isAllPlay) return t('common.allPlay');
    if (playerTarget === null) return t('lineup.playerTargetUnlimited');

    return (
      <>
        <span aria-hidden className="tabular-nums">
          {presentCount}/{playerTarget}
        </span>
        <span className="sr-only">
          {t('lineup.playerTargetProgress', {
            count: presentCount,
            target: playerTarget,
          })}
        </span>
      </>
    );
  };

  return (
    <>
      <label htmlFor={triggerId} className="sr-only">
        {t('lineup.playerTargetInScene', { scene: scene.name })}
      </label>
      <Select value={value} onValueChange={handleValueChange}>
        <IconButtonTooltip label={t('lineup.playerTarget')}>
          <SelectTrigger
            id={triggerId}
            size="sm"
            className={cn('shrink-0', isOffTarget && 'border-destructive')}
          >
            <Users
              aria-hidden
              className={cn('size-3.5', castRoleLabelClasses('player'))}
            />
            <SelectValue>{renderValue()}</SelectValue>
          </SelectTrigger>
        </IconButtonTooltip>
        <SelectContent>
          <SelectItem value={UNLIMITED}>
            {t('lineup.playerTargetUnlimited')}
          </SelectItem>
          <SelectItem value={ALL_PLAY}>{t('common.allPlay')}</SelectItem>
          {TARGET_OPTIONS.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
