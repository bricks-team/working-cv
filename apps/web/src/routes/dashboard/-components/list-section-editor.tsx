import { CloseIcon, PencilIcon, PlusIcon } from "@working-cv/icon";
import {
  Badge,
  Box,
  Button,
  Callout,
  Dialog,
  EmptyState,
  HStack,
  IconButton,
  VStack,
} from "@working-cv/design-system";
import type { ReactNode } from "react";
import { useState } from "react";
import { m } from "~/paraglide/messages";
import { SortableList } from "./sortable-list";
import { useDraftGuard } from "./editor-draft";

type EditTarget = { readonly id: string; readonly kind: "edit" } | { readonly kind: "new" } | null;

interface ListItem {
  readonly id: string;
  readonly showInCv: boolean;
}

interface EditorRenderProps<TItem extends ListItem> {
  readonly inDialog: true;
  readonly item: TItem | null;
  readonly mode: "edit" | "new";
  readonly onCancel: () => void;
  readonly onDone: () => void;
}

interface ListSectionEditorProps<TItem extends ListItem> {
  readonly error?: string | null;
  readonly addLabel: string;
  readonly deleteLabel: string;
  readonly editLabel: string;
  readonly emptyLabel: string;
  readonly getDescription?: (item: TItem) => string | null;
  readonly getMetadata?: (item: TItem) => string | null;
  readonly getTitle: (item: TItem) => string;
  readonly items: TItem[];
  readonly onReorder: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly onRequestDelete: (id: string) => void;
  readonly renderEditor: (props: EditorRenderProps<TItem>) => ReactNode;
}

export function ListSectionEditor<TItem extends ListItem>({
  addLabel,
  deleteLabel,
  editLabel,
  emptyLabel,
  error,
  getDescription,
  getMetadata,
  getTitle,
  items,
  onReorder,
  onRequestDelete,
  renderEditor,
}: ListSectionEditorProps<TItem>) {
  const [editTarget, setEditTarget] = useState<EditTarget>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const confirmLeave = useDraftGuard();

  const openEditor = (target: Exclude<EditTarget, null>) => {
    setEditTarget(target);
    setEditorOpen(true);
  };

  const dismissEditor = () => {
    if (confirmLeave()) setEditorOpen(false);
  };

  const selectedItem =
    editTarget?.kind === "edit" ? (items.find((item) => item.id === editTarget.id) ?? null) : null;
  const isEditing = editTarget?.kind === "new" || selectedItem !== null;

  const editor = isEditing
    ? renderEditor({
        inDialog: true,
        item: selectedItem,
        mode: editTarget?.kind === "new" ? "new" : "edit",
        onCancel: dismissEditor,
        onDone: () => setEditorOpen(false),
      })
    : null;

  const editorTitle =
    editTarget?.kind === "new"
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
      onClick={() => openEditor({ kind: "new" })}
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

      <Box
        className={
          items.length > 0
            ? "min-w-0"
            : "h-[calc(var(--dimension-16)+var(--dimension-8))] overflow-hidden rounded-container border border-border bg-background-layer-elevated px-dimension-3 py-dimension-3 sm:h-dimension-16 sm:rounded-control sm:px-dimension-2 sm:py-dimension-2"
        }
        data-dashboard-list-empty={items.length === 0 ? "" : undefined}
        data-dashboard-list-card=""
      >
        <VStack className={items.length > 0 ? undefined : "h-full"} gap="x3">
          {items.length > 0 ? (
            <SortableList
              items={items}
              keyExtractor={(item) => item.id}
              onReorder={onReorder}
              renderItem={(item) => {
                const title = getTitle(item);
                const description = getDescription?.(item);
                const metadata = getMetadata?.(item);

                return (
                  <HStack align="center" className="min-w-0 flex-1" gap="x2">
                    <Button
                      className="h-auto min-w-0 flex-1 justify-start rounded-control px-dimension-1 py-dimension-1 text-left font-normal hover:bg-transparent active:scale-100 active:bg-transparent data-[pressed]:scale-100 data-[pressed]:bg-transparent sm:px-dimension-2 [&>span]:w-full [&>span>span]:w-full"
                      onClick={() => openEditor({ id: item.id, kind: "edit" })}
                      size="small"
                      type="button"
                      variant="ghost"
                    >
                      <Button.Label className="grid min-w-0 flex-1 gap-dimension-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                        <VStack as="span" className="min-w-0" gap="x1">
                          <HStack as="span" className="min-w-0" gap="x2">
                            <span className="truncate text-body-small font-medium text-text-primary leading-5">
                              {title}
                            </span>
                            {!item.showInCv ? (
                              <Badge className="shrink-0">{m.item_visibility_hidden()}</Badge>
                            ) : null}
                          </HStack>
                          {description ? (
                            <span className="truncate text-caption text-text-tertiary leading-4">
                              {description}
                            </span>
                          ) : null}
                        </VStack>
                        {metadata ? (
                          <span className="shrink-0 tabular-nums text-caption text-text-secondary leading-4 sm:text-right">
                            {metadata}
                          </span>
                        ) : null}
                      </Button.Label>
                    </Button>
                    <HStack
                      align="center"
                      className="shrink-0 opacity-100 transition-opacity duration-fast ease-easing-standard motion-reduce:transition-none sm:opacity-50 sm:group-hover/item:opacity-100 sm:group-focus-within/item:opacity-100"
                      gap="x1"
                    >
                      <IconButton
                        aria-label={`${editLabel} ${title}`}
                        icon={<PencilIcon />}
                        onClick={() => openEditor({ id: item.id, kind: "edit" })}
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
            <EmptyState
              className="h-full justify-center rounded-none border-0 bg-transparent p-0 px-dimension-6"
              title={emptyLabel}
            />
          )}
        </VStack>
      </Box>

      <Dialog.Root
        onOpenChange={(open) => {
          if (open || confirmLeave()) setEditorOpen(open);
        }}
        onOpenChangeComplete={(open) => {
          if (!open) setEditTarget(null);
        }}
        open={editorOpen && isEditing}
      >
        <Dialog.Content size="large">
          <Dialog.Close aria-label={m.dashboard_confirm_cancel()} className="z-10" />
          <Dialog.Header>
            <Dialog.Title>{editorTitle}</Dialog.Title>
          </Dialog.Header>
          {error ? (
            <Callout className="mx-dimension-5 mb-dimension-3" tone="critical">
              {error}
            </Callout>
          ) : null}
          {editor}
        </Dialog.Content>
      </Dialog.Root>
    </VStack>
  );
}
