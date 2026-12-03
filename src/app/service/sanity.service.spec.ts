import { SanityService } from "./sanity.service";
import type { SanityConfig } from "./sanity.tokens";

describe("SanityService", () => {
  afterEach(() => {
    delete (window as any).__sanity;
  });

  it("should report not configured when no config is provided", () => {
    const service = new SanityService(null);
    expect(service.isConfigured()).toBeFalse();
  });

  it("should throw on fetch when sanity is not configured", async () => {
    const service = new SanityService(null);
    await expectAsync(service.fetch("*[_type == 'post']")).toBeRejectedWithError(
      "Sanity is not configured. Provide SANITY_CONFIG or window.__sanity",
    );
  });

  it("should initialize from runtime config on window", () => {
    const runtimeConfig: SanityConfig = {
      projectId: "ofk5anw5",
      dataset: "development",
      apiVersion: "2026-02-14",
      useCdn: true,
    };
    (window as any).__sanity = runtimeConfig;

    const service = new SanityService(null);
    expect(service.isConfigured()).toBeTrue();
  });

  it("should return empty image URL when client is unavailable", () => {
    const service = new SanityService(null);
    expect(service.imageUrl({ _type: "image" })).toBe("");
  });
});
