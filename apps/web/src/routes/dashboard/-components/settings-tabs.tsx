import { ChipTab } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

const settingsTabs = ["layout", "visibility", "theme", "data", "account"] as const;
export type SettingsTab = (typeof settingsTabs)[number];

export function isAccountSettings(section: unknown, tab: unknown): boolean {
  return section === "settings" && (tab === "visibility" || tab === "account");
}

export function resolveSettingsTab(value: unknown): SettingsTab {
  return settingsTabs.find((tab) => tab === value) ?? "layout";
}

export function SettingsTabList() {
  const labels = {
    layout: m.cv_section_layout(),
    visibility: m.profile_form_section_publishing(),
    theme: m.profile_form_theme_settings(),
    data: m.profile_form_data_tab(),
    account: m.profile_form_section_account(),
  };
  return (
    <ChipTab.List
      aria-label={m.profile_form_settings_tabs()}
      className="@container mb-dimension-4 flex sm:mb-dimension-6"
    >
      {settingsTabs.map((value) => (
        <ChipTab.Trigger
          className="text-balance @max-xl:grow @max-xl:basis-1/4 @max-xl:p-dimension-1-5"
          key={value}
          value={value}
        >
          {labels[value]}
        </ChipTab.Trigger>
      ))}
    </ChipTab.List>
  );
}
