import { AutoFillButton } from '@/components/running-order/AutoFillButton';
import { ClearCastButton } from '@/components/running-order/ClearCastButton';

export function CastActions() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <AutoFillButton />
      <ClearCastButton />
    </div>
  );
}
