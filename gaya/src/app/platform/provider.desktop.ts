import { Provider } from "@angular/core";
import { PLATFORM_ADAPTER } from "./index";

export const platformProviders: Provider[] = [
  {
    provide: PLATFORM_ADAPTER,
    useValue: {
      name: "desktop",
      isDesktop: true,
    },
  },
];
