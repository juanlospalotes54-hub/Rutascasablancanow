import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChartContainer } from "@/components/ui/chart";

describe("ChartContainer generated styles", () => {
  it("only emits safe chart tokens and color values", () => {
    const html = renderToStaticMarkup(
      <ChartContainer
        id={'chart"] { color: red; } <script>alert(1)</script>'}
        config={{
          safe: { color: "hsl(var(--chart-1))" },
          "bad] { color": { color: "red" },
          unsafe: { color: "red; }</style><script>alert(1)</script>" },
        }}
      >
        <div />
      </ChartContainer>,
    );

    expect(html).toContain("--color-safe: hsl(var(--chart-1));");
    expect(html).not.toContain("--color-bad");
    expect(html).not.toContain("--color-unsafe");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain('data-chart="chart"]');
  });
});
