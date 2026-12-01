import { Spinner } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

export function MyCvPending() {
  return (
    <div className="grid flex-1 place-items-center" data-my-cv-loading="">
      <Spinner label={m.cv_loading()} variant="secondary" />
    </div>
  );
}
