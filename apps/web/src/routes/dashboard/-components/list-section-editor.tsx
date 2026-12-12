import { dashboardEmptyListClassName } from "./dashboard-layout-measurement";
import { CloseIcon, PencilIcon, PlusIcon } from "@working-cv/icon";
import {
  Badge,
  Box,
  Button,
  Callout,
  cn,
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
import { useLeaveGuard } from "./editor-changes";

type EditTarget = { readonly id: string; readonly kind: "edit" } | { readonly kind: "new" } | null;

interface ListItem {
  readonly id: string;
  readonly showInCv: boolean;
}

type RenderFooter = (state: {
  readonly isSubmitting: boolean;
  readonly processing?: boolean;
}) => ReactNode;

export interface ListEditorFormProps<TItem extends ListItem> {
  readonly initial: TItem | null;
  readonly onSave: (data: Omit<TItem, "id">) => Promise<boolean>;
  readonly renderFooter: RenderFooter;
}

interface EditorRenderProps<TItem extends ListItem> {
  readonly item: TItem | null;
  readonly onDone: () => void;
  readonly renderFooter: RenderFooter;
}

interface ListSectionEditorProps<TItem extends ListItem> {
  readonly error?: string | null;
  readonly addLabel: string;
  readonly editLabel: string;
  readonly emptyLabel: string;
  readonly getDescription?: (item: TItem) => ReactNode;
  readonly getMetadata?: (item: TItem) => string | null;
  readonly getTitle: (item: TItem) => string;
  readonly items: TItem[];
  readonly onReorder: (fromIndex: number, toIndex: number) => Promise<boolean> | void;
  readonly onRequestDelete: (id: string) => void;
  readonly renderEditor: (props: EditorRenderProps<TItem>) => ReactNode;
}

export function ListSectionEditor<TItem extends ListItem>({
  addLabel,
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
  const confirmLeave = useLeaveGuard();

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
  const editorTitle = selectedItem ? editLabel : addLabel;

  const editor = isEditing
    ? renderEditor({
        item: selectedItem,
        onDone: () => setEditorOpen(false),
        renderFooter: ({ isSubmitting, processing }) => (
          <Dialog.Footer>
            {selectedItem ? (
              <Button disabled={isSubmitting} onClick={dismissEditor} type="button" variant="ghost">
                {m.dashboard_confirm_cancel()}
              </Button>
            ) : null}
            <Button loading={isSubmitting || processing} type="submit">
              {editorTitle}
            </Button>
          </Dialog.Footer>
        ),
      })
    : null;

  const addButton = (
    <Button
      data-dashboard-add=""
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
      {items.length > 0 ? <HStack justify="end">{addButton}</HStack> : null}

      <Box
        className={items.length > 0 ? "min-w-0" : dashboardEmptyListClassName}
        data-dashboard-list-empty={items.length === 0 ? "" : undefined}
        data-dashboard-list-card=""
      >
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
                    static
                    data-dashboard-edit-id={item.id}
                    className="h-auto min-w-0 flex-1 justify-start rounded-control px-dimension-1 py-dimension-1 text-left font-normal whitespace-normal hover:bg-transparent active:bg-transparent data-[pressed]:bg-transparent sm:px-dimension-2 [&>span]:w-full [&>span>span]:w-full"
                    onClick={() => openEditor({ id: item.id, kind: "edit" })}
                    size="small"
                    type="button"
                    variant="ghost"
                  >
                    <Button.Label className="grid min-w-0 flex-1 grid-cols-1 gap-dimension-1 wrap-anywhere @lg:grid-cols-[minmax(0,1fr)_fit-content(50%)] @lg:items-center @lg:gap-dimension-2">
                      <VStack as="span" className="min-w-0" gap="x1">
                        <HStack as="span" align="center" className="min-w-0" gap="x2" wrap="wrap">
                          <span className="line-clamp-2 min-w-0 text-body-small font-medium text-text-primary leading-5">
                            {title}
                          </span>
                          {!item.showInCv ? (
                            <Badge className="shrink-0">{m.item_visibility_hidden()}</Badge>
                          ) : null}
                        </HStack>
                        {description ? (
                          <span
                            className={cn(
                              "text-caption text-text-tertiary leading-4",
                              typeof description === "string" && "line-clamp-2",
                            )}
                          >
                            {description}
                          </span>
                        ) : null}
                      </VStack>
                      {metadata ? (
                        <span className="min-w-0 tabular-nums text-caption text-text-secondary leading-4 @lg:text-right">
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
                      aria-label={`${m.dashboard_edit()} ${title}`}
                      icon={<PencilIcon />}
                      onClick={() => openEditor({ id: item.id, kind: "edit" })}
                      size="small"
                      type="button"
                    />
                    <IconButton
                      aria-label={`${m.dashboard_delete()} ${title}`}
                      data-dashboard-delete-id={item.id}
                      icon={<CloseIcon />}
                      onClick={() => {
                        setEditTarget(null);
                        onRequestDelete(item.id);
                      }}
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
            action={addButton}
            className="justify-center rounded-none border-0 bg-transparent p-dimension-2"
            title={emptyLabel}
          />
        )}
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
