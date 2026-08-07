export type ControlSize = "xsmall" | "small" | "medium" | "large" | "xlarge" | "xxlarge";

export const controlHeightClassNames: Record<ControlSize, string> = {
  xsmall: "h-control-height-xsmall",
  small: "h-control-height-small",
  medium: "h-control-height-medium",
  large: "h-control-height-large",
  xlarge: "h-control-height-xlarge",
  xxlarge: "h-control-height-xxlarge",
};

export const controlWidthClassNames: Record<ControlSize, string> = {
  xsmall: "w-control-height-xsmall",
  small: "w-control-height-small",
  medium: "w-control-height-medium",
  large: "w-control-height-large",
  xlarge: "w-control-height-xlarge",
  xxlarge: "w-control-height-xxlarge",
};

export const controlPaddingClassNames: Record<ControlSize, string> = {
  xsmall: "px-dimension-2",
  small: "px-dimension-2-5",
  medium: "px-dimension-3",
  large: "px-dimension-3-5",
  xlarge: "px-dimension-4",
  xxlarge: "px-dimension-5",
};

export const controlSelectPaddingClassNames: Record<ControlSize, string> = {
  xsmall: "pl-dimension-2 pr-dimension-6",
  small: "pl-dimension-2-5 pr-dimension-7",
  medium: "pl-dimension-3 pr-dimension-8",
  large: "pl-dimension-3-5 pr-dimension-9",
  xlarge: "pl-dimension-4 pr-dimension-10",
  xxlarge: "pl-dimension-5 pr-dimension-11",
};

export const controlTextClassNames: Record<ControlSize, string> = {
  xsmall: "text-caption leading-4",
  small: "text-body-small leading-5",
  medium: "text-body-small leading-5",
  large: "text-body-small leading-5",
  xlarge: "text-body-small leading-5",
  xxlarge: "text-body-small leading-5",
};

export const controlSelectTextClassNames: Record<ControlSize, string> = {
  xsmall: "text-caption leading-4",
  small: "text-caption leading-4",
  medium: "text-body-small leading-5",
  large: "text-body-small leading-5",
  xlarge: "text-body-small leading-5",
  xxlarge: "text-body-small leading-5",
};

export const controlInputTextClassNames: Record<ControlSize, string> = {
  xsmall: "text-body leading-5 sm:text-body-small",
  small: "text-body leading-5 sm:text-body-small",
  medium: "text-body leading-5 sm:text-body-small",
  large: "text-body leading-5 sm:text-body-small",
  xlarge: "text-body leading-5 sm:text-body-small",
  xxlarge: "text-body leading-5 sm:text-body-small",
};

export const controlGapClassNames: Record<ControlSize, string> = {
  xsmall: "gap-dimension-1",
  small: "gap-dimension-1",
  medium: "gap-dimension-1",
  large: "gap-dimension-1-5",
  xlarge: "gap-dimension-2",
  xxlarge: "gap-dimension-2",
};

export const controlIconClassNames: Record<ControlSize, string> = {
  xsmall: "[&_[data-button-icon]]:size-[14px]",
  small: "[&_[data-button-icon]]:size-[16px]",
  medium: "[&_[data-button-icon]]:size-[16px]",
  large: "[&_[data-button-icon]]:size-[18px]",
  xlarge: "[&_[data-button-icon]]:size-[20px]",
  xxlarge: "[&_[data-button-icon]]:size-[20px]",
};

export const controlIconSizeValues: Record<ControlSize, string> = {
  xsmall: "14px",
  small: "16px",
  medium: "16px",
  large: "18px",
  xlarge: "20px",
  xxlarge: "20px",
};

export const controlIconSizeClassNames: Record<ControlSize, string> = {
  xsmall: "size-[14px]",
  small: "size-4",
  medium: "size-4",
  large: "size-[18px]",
  xlarge: "size-5",
  xxlarge: "size-5",
};
