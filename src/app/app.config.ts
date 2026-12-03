import { ApplicationConfig, Provider, provideZoneChangeDetection } from "@angular/core";
import { provideRouter } from "@angular/router";
import { provideAnimations } from "@angular/platform-browser/animations";
import { provideHttpClient } from "@angular/common/http";
import { routes } from "./app.routes";
import { SANITY_CONFIG } from "./service/sanity.tokens";

const sanityRuntimeProvider: Provider = {
  provide: SANITY_CONFIG,
  useFactory: () => {
    try {
      return (window as any).__sanity ?? null;
    } catch {
      return null;
    }
  },
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimations(),
    provideHttpClient(),
    sanityRuntimeProvider,
  ],
};
