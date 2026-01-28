import { Provider } from "@angular/core";

export const PLATFORM_ADAPTER = "PLATFORM_ADAPTER" as const;

export interface PlatformAdapter {
  name: string;
  isDesktop: boolean;
}

// Re-export platformProviders from a file that will be swapped by Angular fileReplacements
export { platformProviders } from "./provider";

