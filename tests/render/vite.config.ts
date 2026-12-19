import { defineConfig } from "vite";
import ts from "typescript";
import type { FunctionDeclaration, FunctionExpression } from "typescript";

const widgets = new Set([
  "PublicDemo", "AppShell", "WorkspaceSidebar", "WorkspaceHeader", "Navigation", "PageOutlet",
  "MarketDirectory", "MarketPanel", "MarketChart", "WorkerChart", "MarketDepth", "SummaryWidget",
  "AnalyticsPage", "PriceTrend", "AnalyticsScanner",
]);

// Instrument only this test's production build, not the shipped application.
// A layout effect measures commits, not render attempts discarded by React.
export default defineConfig({
  build: { target: "es2022", outDir: "dist-profile" },
  plugins: [{
    name: "test-widget-commits",
    enforce: "pre",
    transform(source, id) {
      if (!id.includes("/ui/") || !id.endsWith(".tsx")) return;
      const ast = ts.createSourceFile(id, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const offsets: Array<[number, string]> = [];
      function visit(node: ts.Node) {
        if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) {
          const fn: FunctionDeclaration | FunctionExpression = node;
          const name = fn.name?.text;
          if (fn.body && name && widgets.has(name)) offsets.push([fn.body.getStart(ast) + 1, name]);
        }
        ts.forEachChild(node, visit);
      }
      visit(ast);
      if (!offsets.length) return;
      for (const [offset, name] of offsets.sort((a, b) => b[0] - a[0])) {
        source = source.slice(0, offset) + `
          __useCommitEffect(() => {
            const counts = globalThis.__workspaceCommits ??= {};
            counts[${JSON.stringify(name)}] = (counts[${JSON.stringify(name)}] ?? 0) + 1;
          });` + source.slice(offset);
      }
      return `import { useLayoutEffect as __useCommitEffect } from "react";\n${source}`;
    },
  }],
});
