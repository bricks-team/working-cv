import {
  Component,
  Suspense,
  lazy,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type RefObject,
} from "react";
import { Button, Callout, Dialog, Spinner } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

class ContentBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface FallbackOptions {
  readonly onCancel?: () => void;
  readonly fallbackDialog?: {
    readonly open: boolean;
    readonly title: string;
    readonly cancelLabel: string;
    readonly finalFocus: RefObject<HTMLButtonElement | null>;
  };
}

function LoadingContent({
  fallbackDialog,
  onRetry,
  onCancel,
}: FallbackOptions & { readonly onRetry?: () => void }) {
  const cancelling = useRef(false);
  let content;
  if (onRetry) {
    content = (
      <Callout role="alert" tone="critical">
        <p>{m.error_description()}</p>
        <Button onClick={onRetry} type="button" variant="outline">
          {m.error_try_again()}
        </Button>
      </Callout>
    );
  } else if (fallbackDialog) {
    content = <Spinner aria-busy="true" label={fallbackDialog.title} />;
  } else {
    content = <output>{onCancel ? m.cv_loading() : m.dashboard_loading()}</output>;
  }
  if (!onCancel) return content;
  const cancel = () => {
    cancelling.current = true;
    onCancel();
  };
  return (
    <Dialog.Root
      open={fallbackDialog?.open ?? true}
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <Dialog.Content
        finalFocus={
          fallbackDialog ? () => cancelling.current && fallbackDialog.finalFocus.current : undefined
        }
        size="small"
      >
        <Dialog.Close
          aria-label={
            fallbackDialog
              ? m.accessibility_dialog_close({ title: fallbackDialog.title })
              : m.dashboard_review_close()
          }
        />
        <Dialog.Header>
          <Dialog.Title>{fallbackDialog?.title ?? m.dashboard_review_title()}</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>{content}</Dialog.Body>
        <Dialog.Footer>
          <Button onClick={cancel} type="button" variant="ghost">
            {fallbackDialog?.cancelLabel ?? m.dashboard_review_close()}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function DashboardDeferredContent<Props extends object>({
  load,
  componentProps,
  ...fallback
}: FallbackOptions & {
  readonly load: () => Promise<{ default: ComponentType<Props> }>;
  readonly componentProps: Props;
}) {
  const [attempt, setAttempt] = useState(0);
  const { Deferred, key } = useMemo(
    () => ({ Deferred: lazy(load), key: attempt }),
    [attempt, load],
  );
  return (
    <ContentBoundary
      key={key}
      fallback={
        <LoadingContent {...fallback} onRetry={() => setAttempt((current) => current + 1)} />
      }
    >
      <Suspense fallback={<LoadingContent {...fallback} />}>
        <Deferred {...componentProps} />
      </Suspense>
    </ContentBoundary>
  );
}
