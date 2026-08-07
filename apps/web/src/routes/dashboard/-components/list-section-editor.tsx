import { CloseIcon, PencilIcon, PlusIcon } from "@working-cv/icon";
import { Button, Dialog, EmptyState, HStack, IconButton, VStack } from "@working-cv/design-system";
import type { ReactNode } from "react";
import { useState } from "react";
import { SortableList } from "./sortable-list";

type EditTarget = string | "new" | null;

interface ListItem {
  readonly id: string;
}

interface EditorRenderProps<TItem extends ListItem> {
  readonly inDialog: true;
  readonly item: TItem | null;
  readonly mode: "edit" | "new";
  readonly onCancel: () => void;
  readonly onDone: () => void;
}

interface ListSectionEditorProps<TItem extends ListItem> {
  readonly addLabel: string;
  readonly deleteLabel: string;
  readonly editLabel: string;
  readonly emptyLabel: string;
  readonly getDescription?: (item: TItem) => string | null;
  readonly getTitle: (item: TItem) => string;
  readonly items: TItem[];
  readonly onReorder: (fromIndex: number, toIndex: number) => void;
  readonly onRequestDelete: (id: string) => void;
  readonly renderEditor: (props: EditorRenderProps<TItem>) => ReactNode;
}

export function ListSectionEditor<TItem extends ListItem>({
  addLabel,
  deleteLabel,
  editLabel,
  emptyLabel,
  getDescription,
  getTitle,
  items,
  onReorder,
  onRequestDelete,
  renderEditor,
}: ListSectionEditorProps<TItem>) {
  const [editTarget, setEditTarget] = useState<EditTarget>(null);

  const selectedItem =
    editTarget && editTarget !== "new"
      ? (items.find((item) => item.id === editTarget) ?? null)
      : null;
  const isEditing = editTarget === "new" || selectedItem !== null;

  const editor = isEditing
    ? renderEditor({
        inDialog: true,
        item: selectedItem,
        mode: editTarget === "new" ? "new" : "edit",
        onCancel: () => setEditTarget(null),
        onDone: () => setEditTarget(null),
      })
    : null;

  const editorTitle =
    editTarget === "new"
      ? addLabel
      : selectedItem
        ? `${editLabel} ${getTitle(selectedItem)}`
        : addLabel;

  const requestDelete = (id: string) => {
    setEditTarget(null);
    onRequestDelete(id);
  };

  const addButton = (
    <Button
      onClick={() => setEditTarget("new")}
      prefix={<PlusIcon />}
      size="small"
      type="button"
      variant="outline"
    >
      <Button.Label>{addLabel}</Button.Label>
    </Button>
  );

  return (
    <VStack gap="x3">
      <HStack justify="end">{addButton}</HStack>

      <div
        className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
        data-dashboard-list-card=""
      >
        <VStack className="p-dimension-5" gap="x3">
          {items.length > 0 ? (
            <SortableList
              items={items}
              keyExtractor={(item) => item.id}
              onReorder={onReorder}
              renderItem={(item) => {
                const title = getTitle(item);
                const description = getDescription?.(item);

                return (
                  <HStack
                    align="center"
                    className="group/item border-border border-b px-dimension-4 py-dimension-3 transition-colors duration-fast ease-easing-standard motion-reduce:transition-none last:border-b-0 hover:bg-background-transparent-hover active:bg-background-transparent-pressed"
                    gap="x3"
                  >
                    <Button
                      className="h-auto min-w-0 flex-1 justify-start rounded-none px-0 py-0 text-left font-normal hover:bg-transparent active:bg-transparent"
                      onClick={() => setEditTarget(item.id)}
                      size="small"
                      type="button"
                      variant="ghost"
                    >
                      <Button.Label>
                        <span className="flex min-w-0 items-baseline gap-dimension-1 text-body-small leading-5">
                          <span className="truncate font-medium text-text-primary">{title}</span>
                          {description ? (
                            <>
                              <span className="shrink-0 text-text-tertiary">·</span>
                              <span className="truncate text-text-tertiary">{description}</span>
                            </>
                          ) : null}
                        </span>
                      </Button.Label>
                    </Button>
                    <HStack
                      align="center"
                      className="shrink-0 opacity-100 transition-opacity duration-fast ease-easing-standard motion-reduce:transition-none sm:opacity-60 sm:group-hover/item:opacity-100 sm:group-focus-within/item:opacity-100"
                      gap="x1"
                    >
                      <IconButton
                        aria-label={`${editLabel} ${title}`}
                        icon={<PencilIcon />}
                        onClick={() => setEditTarget(item.id)}
                        size="small"
                        type="button"
                      />
                      <IconButton
                        aria-label={`${deleteLabel} ${title}`}
                        icon={<CloseIcon />}
                        onClick={() => requestDelete(item.id)}
                        size="small"
                        type="button"
                        variant="ghost"
                      />
                    </HStack>
                  </HStack>
                );
              }}
            />
          ) : (
            <EmptyState className="rounded-none border-0 bg-transparent px-0" title={emptyLabel} />
          )}
        </VStack>
      </div>

      <Dialog.Root onOpenChange={(open) => !open && setEditTarget(null)} open={isEditing}>
        <Dialog.Content size="large">
          <Dialog.Title className="sr-only">{editorTitle}</Dialog.Title>
          <Dialog.Close className="z-10" />
          {editor}
        </Dialog.Content>
      </Dialog.Root>
    </VStack>
  );
}
