import Icon from "../icon";
import type { IconProps } from "../types";

export const SparkleFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M10 2Q10 10 18 10Q10 10 10 18Q10 10 2 10Q10 10 10 2Z" />
      <path d="M18 14Q18 18 22 18Q18 18 18 22Q18 18 14 18Q18 18 18 14Z" />
    </svg>
  </Icon>
);

SparkleFilledIcon.displayName = "SparkleFilledIcon";
