import type { KeyboardCoordinateGetter } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import type { DndDragData } from '@/lib/dnd-ids';

/**
 * Scene cards contain cast drop zones. Without filtering, the first arrow press
 * lands on a zone inside the dragged card instead of the next scene.
 */
export const sceneAwareKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  args,
) => {
  const { active, droppableContainers } = args.context;
  const activeData = active?.data.current as DndDragData | undefined;

  if (activeData?.type !== 'scene') {
    return sortableKeyboardCoordinates(event, args);
  }

  const ContainersMap =
    droppableContainers.constructor as new () => typeof droppableContainers;
  const sceneContainers = new ContainersMap();

  for (const [id, container] of droppableContainers) {
    if (container?.data.current?.type === 'scene') {
      sceneContainers.set(id, container);
    }
  }

  return sortableKeyboardCoordinates(event, {
    ...args,
    context: { ...args.context, droppableContainers: sceneContainers },
  });
};
