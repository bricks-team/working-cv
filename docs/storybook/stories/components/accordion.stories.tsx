import { Accordion, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function AccordionCatalog() {
  return (
    <Stack className="max-w-xl" gap="x8">
      <Accordion.Root defaultValue={["sharing"]}>
        <Accordion.Item value="sharing">
          <Accordion.Header>
            <Accordion.Trigger>
              Who can see a published CV?
              <Accordion.Chevron />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p className="pb-dimension-5 text-body-small text-foreground-muted">
              Anyone with the public URL can view the published snapshot.
            </p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="private">
          <Accordion.Header>
            <Accordion.Trigger>
              How is a private CV protected?
              <Accordion.Chevron />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p className="pb-dimension-5 text-body-small text-foreground-muted">
              Private CV content is stored in encrypted form and protected by access controls.
            </p>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion.Root>

      <Accordion.Root disabled>
        <Accordion.Item value="disabled">
          <Accordion.Header>
            <Accordion.Trigger>
              Disabled question
              <Accordion.Chevron />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Unavailable answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion.Root>
    </Stack>
  );
}

const meta = { title: "Catalog/Accordion", component: AccordionCatalog } satisfies Meta<
  typeof AccordionCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
