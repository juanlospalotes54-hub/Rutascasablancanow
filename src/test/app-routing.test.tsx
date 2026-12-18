import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  rootRouteId,
  RouterProvider,
} from "@tanstack/react-router";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the main map, news, and business routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const [path, routeId] of [
      ["/mapa", "/mapa"],
      ["/noticias", "/noticias"],
      ["/pymes", "/pymes"],
      ["/traducir", "/traducir"],
      ["/moderacion", "/_authenticated/moderacion"],
    ] as const) {
      expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
    }
  });

  it("server-renders the app without a browser window", async () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/mapa"] }),
    });
    await router.load();

    vi.stubGlobal("window", undefined);
    try {
      const html = renderToString(<RouterProvider router={router} />);
      expect(html).toContain('aria-current="page"');
      expect(html).toContain("<h1");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
