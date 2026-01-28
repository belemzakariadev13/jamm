import { Provider } from "@angular/core";
import { PLATFORM_ADAPTER } from "./index";

export const DesktopPlatformProvider: Provider = {
  provide: PLATFORM_ADAPTER,
  useValue: {
    name: "desktop",
    isDesktop: true,
  },
};
