import {
  Component,
  Suspense,
  lazy,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { Button, Callout, Dialog } from "@working-cv/design-system";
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

function LoadingContent({
  failed = false,
  onRetry,
  onCancel,
  title,
}: {
  readonly title?: string;
  readonly failed?: boolean;
  readonly onRetry?: () => void;
  readonly onCancel?: () => void;
}) {
  const content = failed ? (
    <Callout role="alert" tone="critical">
      <p>{m.error_description()}</p>
      <Button onClick={onRetry} type="button" variant="outline">
        {m.error_try_again()}
      </Button>
    </Callout>
  ) : (
    <output>{m.dashboard_loading()}</output>
  );
  if (!onCancel) return content;
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <Dialog.Content size="small">
        <Dialog.Close aria-label={m.dashboard_review_close()} />
        <Dialog.Header>
          <Dialog.Title>{title ?? m.dashboard_review_title()}</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>{content}</Dialog.Body>
        <Dialog.Footer>
          <Button onClick={onCancel} type="button" variant="ghost">
            {m.dashboard_review_close()}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function DashboardDeferredContent<Props extends object>({
  load,
  componentProps,
  onCancel,
  loadingTitle,
}: {
  readonly load: () => Promise<{ default: ComponentType<Props> }>;
  readonly componentProps: Props;
  readonly loadingTitle?: string;
  readonly onCancel?: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const Deferred = useMemo(() => {
    void attempt;
    return lazy(load);
  }, [attempt, load]);
  return (
    <ContentBoundary
      key={attempt}
      fallback={
        <LoadingContent
          failed
          onRetry={() => setAttempt((current) => current + 1)}
          onCancel={onCancel}
          title={loadingTitle}
        />
      }
    >
      <Suspense fallback={<LoadingContent onCancel={onCancel} title={loadingTitle} />}>
        <Deferred {...componentProps} />
      </Suspense>
    </ContentBoundary>
  );
}
