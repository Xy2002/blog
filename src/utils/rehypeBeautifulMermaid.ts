import { renderMermaidSVG } from "beautiful-mermaid";
import { visit } from "unist-util-visit";

// Nuxt design system palette, matching src/styles/theme.css.
// Colors are emitted as CSS variables so light/dark switching needs no re-render.
const colors = {
  bg: "var(--background)",
  fg: "var(--foreground)",
  line: "var(--muted-foreground)",
  accent: "var(--accent)",
  muted: "var(--muted-foreground)",
  surface: "var(--muted)",
  border: "var(--border)",
};

function textOf(node: any): string {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

export function rehypeBeautifulMermaid() {
  return (tree: any) => {
    visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
      if (!parent || index === undefined || node.tagName !== "pre") return;
      const code = node.children?.find((c: any) => c.tagName === "code");
      const classes: string[] = code?.properties?.className ?? [];
      if (!classes.includes("language-mermaid")) return;
      try {
        const svg = renderMermaidSVG(textOf(code), colors);
        parent.children[index] = {
          type: "element",
          tagName: "figure",
          properties: { className: ["mermaid-figure"] },
          children: [{ type: "raw", value: svg }],
        };
      } catch {
        // Leave the code block as-is if rendering fails.
      }
    });
  };
}
