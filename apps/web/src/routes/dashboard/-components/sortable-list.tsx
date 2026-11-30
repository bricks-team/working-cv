import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripHorizontalIcon } from "@working-cv/icon";
import { Box, cn, HStack, IconButton, VStack } from "@working-cv/design-system";
import type { ReactNode } from "react";
import { useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { m } from "~/paraglide/messages";

interface RowProps {
  children: ReactNode;
  dragHandleProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
  dragLabel: string;
  overlay?: boolean;
  compact: boolean;
}

function SortableRow({ children, dragHandleProps, dragLabel, compact, overlay = false }: RowProps) {
  return (
    <HStack
      align="center"
      className={cn(
        "group/item w-full min-w-0 max-w-full bg-background-layer-elevated transition-[background-color,box-shadow,opacity] duration-fast ease-easing-standard motion-reduce:transition-none",
        compact
          ? "py-dimension-2"
          : "h-[calc(var(--dimension-16)+var(--dimension-8))] rounded-container border border-border px-dimension-3 py-dimension-3 sm:h-dimension-16 sm:rounded-control sm:px-dimension-2 sm:py-dimension-2",
        overlay
          ? "bg-background-layer-elevated shadow-elevation-overlay"
          : "focus-within:bg-background-neutral-weak-hover [@media(hover:hover)]:hover:bg-background-neutral-weak-hover",
      )}
      data-sortable-row=""
      gap="x2"
    >
      {dragHandleProps ? (
        <IconButton
          aria-label={dragLabel}
          className="touch-none cursor-grab text-foreground-muted active:cursor-grabbing"
          data-dashboard-drag-handle=""
          icon={<GripHorizontalIcon />}
          size="small"
          type="button"
          variant="ghost"
          {...dragHandleProps}
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-control-height-small shrink-0 cursor-grabbing items-center justify-center text-text-placeholder"
        >
          <GripHorizontalIcon size={16} />
        </span>
      )}
      <Box className="min-w-0 flex-1">{children}</Box>
    </HStack>
  );
}

interface SortableItemProps {
  children: ReactNode;
  dragLabel: string;
  id: string;
  disabled: boolean;
  compact: boolean;
}

function SortableItem({ id, children, dragLabel, disabled, compact }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });

  return (
    <li
      className="w-full min-w-0"
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.24 : 1,
        willChange: isDragging ? "transform" : undefined,
      }}
      data-dragging={isDragging || undefined}
    >
      <SortableRow
        compact={compact}
        dragHandleProps={{ ...attributes, ...listeners, disabled }}
        dragLabel={dragLabel}
      >
        {children}
      </SortableRow>
    </li>
  );
}

interface SortableListProps<T> {
  items: T[];
  compact?: boolean;
  disabled?: boolean;
  getItemLabel?: (item: T) => string;
  keyExtractor: (item: T) => string;
  onReorder: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  renderItem: (item: T) => ReactNode;
}

export function SortableList<T>({
  items,
  compact = false,
  disabled = false,
  getItemLabel,
  keyExtractor,
  renderItem,
  onReorder,
}: SortableListProps<T>) {
  const contextId = useId();
  const [order, setOrder] = useState<{ source: T[]; items: T[] } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragWidth, setDragWidth] = useState<number | null>(null);

  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const localItems = order && (pending || order.source === items) ? order.items : items;

  const localIds = localItems.map(keyExtractor);
  const activeItem = activeId
    ? (localItems.find((item) => keyExtractor(item) === activeId) ?? null)
    : null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDragWidth(active.rect.current.initial?.width ?? null);
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    setDragWidth(null);

    if (disabled || pendingRef.current || !over || active.id === over.id) {
      return;
    }

    const oldIndex = localIds.indexOf(String(active.id));
    const newIndex = localIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setOrder({ source: items, items: arrayMove(localItems, oldIndex, newIndex) });
    try {
      const saved = await onReorder(oldIndex, newIndex);
      if (saved === false) setOrder(null);
    } catch {
      setOrder(null);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  function handleDragCancel() {
    setActiveId(null);
    setDragWidth(null);
  }

  const dragLabel = m.accessibility_drag_to_reorder();

  const announcements = useMemo(
    () => ({
      onDragStart() {
        return m.accessibility_drag_started();
      },
      onDragOver({ over }: DragOverEvent) {
        if (over) {
          const position = localIds.indexOf(String(over.id)) + 1;
          return m.accessibility_drag_over({ position });
        }
        return "";
      },
      onDragEnd({ over }: DragEndEvent) {
        if (over) {
          const position = localIds.indexOf(String(over.id)) + 1;
          return m.accessibility_drag_ended({ position });
        }
        return m.accessibility_drag_cancelled();
      },
      onDragCancel() {
        return m.accessibility_drag_cancelled();
      },
    }),
    [localIds],
  );

  return (
    <DndContext
      accessibility={{ announcements }}
      collisionDetection={closestCenter}
      id={contextId}
      modifiers={[restrictToVerticalAxis]}
      onDragCancel={handleDragCancel}
      onDragEnd={(event) => void handleDragEnd(event)}
      onDragStart={handleDragStart}
      sensors={sensors}
    >
      <SortableContext items={localIds} strategy={verticalListSortingStrategy}>
        <VStack
          as={compact ? "ol" : "ul"}
          className={cn("w-full min-w-0", compact && "divide-y divide-border")}
          gap={compact ? undefined : "x2"}
        >
          {localItems.map((item) => {
            const key = keyExtractor(item);
            return (
              <SortableItem
                compact={compact}
                disabled={disabled || pending}
                dragLabel={getItemLabel ? `${dragLabel}: ${getItemLabel(item)}` : dragLabel}
                id={key}
                key={key}
              >
                {renderItem(item)}
              </SortableItem>
            );
          })}
        </VStack>
      </SortableContext>

      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay
            dropAnimation={{
              duration: 200,
              easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
            }}
          >
            {activeItem ? (
              <Box
                aria-hidden="true"
                inert
                style={dragWidth === null ? undefined : { width: dragWidth }}
              >
                <SortableRow compact={compact} dragLabel={dragLabel} overlay>
                  {renderItem(activeItem)}
                </SortableRow>
              </Box>
            ) : null}
          </DragOverlay>,
          document.body,
        )}
    </DndContext>
  );
}
