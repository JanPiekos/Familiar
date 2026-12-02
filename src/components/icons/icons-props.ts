import type { CentralIconBaseProps } from "@central-icons-react/round-outlined-radius-3-stroke-2/CentralIconBase";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

export type IconProps = CentralIconBaseProps;
export type IconComponent = ComponentType<IconProps>;

export const getIconClassName = (className?: string) => cn("shrink-0", className);
