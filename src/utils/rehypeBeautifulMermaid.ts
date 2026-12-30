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

// The library derives node fills with color-mix() from bg+fg, which breaks
// when bg/fg are CSS variables. Override the derived variables with the
// blog's own tokens so nodes stay subtle in both themes.
const styleOverride = `<style>
.mermaid-figure svg { max-width: 100%; height: auto; }
.mermaid-figure {
  --_text: var(--foreground);
  --_text-sec: var(--muted-foreground);
  --_text-muted: var(--muted-foreground);
  --_text-faint: var(--muted-foreground);
  --_line: var(--muted-foreground);
  --_arrow: var(--accent);
  --_node-fill: var(--muted);
  --_node-stroke: var(--border);
  --_group-fill: transparent;
  --_group-stroke: var(--border);
  --_inner-stroke: var(--border);
  --_key-badge: var(--muted);
}
</style>`;

function textOf(node: any): string {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

export function rehypeBeautifulMermaid() {
  return (tree: any) => {
    visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
      if (!parent || index === undefined || node.tagName !== "pre") return;
      // Shiki runs before user rehype plugins and stamps data-language on <pre>.
      if (node.properties?.dataLanguage !== "mermaid") return;
      const code = node.children?.find((c: any) => c.tagName === "code");
      if (!code) return;
      try {
        const svg = renderMermaidSVG(textOf(code), colors);
        parent.children[index] = {
          type: "element",
          tagName: "figure",
          properties: { className: ["mermaid-figure"] },
          children: [{ type: "raw", value: styleOverride + svg }],
        };
      } catch {
        // Leave the code block as-is if rendering fails.
      }
    });
  };
}
