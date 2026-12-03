import { Routes } from "@angular/router";
import { routes } from "./app.routes";
import { LayoutComponent } from "./layout/layout/layout.component";

describe("app routes", () => {
  it("should redirect root path to index", () => {
    const rootRoute = routes.find((route) => route.path === "");
    expect(rootRoute?.redirectTo).toBe("index");
    expect(rootRoute?.pathMatch).toBe("full");
  });

  it("should lazy-load content under layout", async () => {
    const layoutRoute = routes.find(
      (route) => route.path === "" && route.component === LayoutComponent,
    );

    expect(layoutRoute).toBeDefined();
    expect(layoutRoute?.loadChildren).toBeDefined();

    const loaded = await layoutRoute!.loadChildren!();
    expect(Array.isArray(loaded)).toBeTrue();
    const childRoutes = loaded as Routes;
    expect(childRoutes.some((route) => route.path === "index")).toBeTrue();
  });

  it("should redirect unknown routes to 404", () => {
    const fallbackRoute = routes.find((route) => route.path === "**");
    expect(fallbackRoute?.redirectTo).toBe("404");
  });
});
