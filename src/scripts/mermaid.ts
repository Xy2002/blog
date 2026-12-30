async function renderMermaid() {
  const blocks = document.querySelectorAll<HTMLElement>(
    'pre[data-language="mermaid"], pre > code.language-mermaid'
  );
  if (blocks.length === 0) return;

  const { default: mermaid } = await import("mermaid");
  const dark = document.documentElement.dataset.theme === "dark";
  mermaid.initialize({
    startOnLoad: false,
    theme: dark ? "dark" : "neutral",
    fontFamily: "inherit",
  });

  let i = 0;
  for (const block of blocks) {
    const pre = block.tagName === "PRE" ? block : block.parentElement;
    if (!pre || pre.dataset.mermaidDone) continue;
    const source = block.textContent ?? "";
    try {
      const { svg } = await mermaid.render(`mermaid-${Date.now()}-${i++}`, source);
      const figure = document.createElement("figure");
      figure.className = "mermaid-figure";
      figure.innerHTML = svg;
      pre.replaceWith(figure);
    } catch {
      // Leave the code block as-is if rendering fails.
    }
  }
}

renderMermaid();
document.addEventListener("astro:page-load", renderMermaid);
