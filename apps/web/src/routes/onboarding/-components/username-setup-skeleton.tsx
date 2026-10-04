import { Box, Button, Field, TextField, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { m } from "~/paraglide/messages";

export function UsernameSetupSkeleton() {
  return (
    <>
      <output aria-busy="true" className="sr-only">
        {m.username_loading()}
      </output>
      <FocusedPageShell contentSize="narrow">
        <LayoutSkeleton>
          <VStack align="center" gap="x3">
            <div>
              <WorkingCvWordmark className="h-5 w-auto" />
            </div>
            <h1 className="mt-8 text-balance break-keep text-center font-semibold text-2xl text-text-primary">
              {m.username_title()}
            </h1>
          </VStack>
          <Box className="mt-8 rounded-container border border-border bg-background-layer-elevated p-dimension-5 shadow-sm">
            <Field.Root controlId="skeleton-username" required>
              <Field.Header>
                <Field.Label>{m.username_label()}</Field.Label>
              </Field.Header>
              <TextField disabled stretch />
              <Field.Footer>
                <Field.Description>
                  {m.username_url_hint({ username: "username" })}
                </Field.Description>
              </Field.Footer>
            </Field.Root>
            <Box className="h-dimension-5" />
            <Button className="w-full" size="large" disabled>
              {m.username_continue()}
            </Button>
          </Box>
        </LayoutSkeleton>
      </FocusedPageShell>
    </>
  );
}
