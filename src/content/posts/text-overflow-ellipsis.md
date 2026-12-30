---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "文本溢出显示省略号"
slug: text-overflow-ellipsis
featured: false
draft: false
tags:
  - CSS
description: "关于文本溢出显示省略号的 CSS 笔记。"
---

## 单行文本溢出显示省略号

```CSS
.single-line-ellipsis {
  white-space: nowrap;      /* 防止文本换行 */
  overflow: hidden;         /* 隐藏溢出的文本 */
  text-overflow: ellipsis;  /* 对溢出文本显示省略号 (…) */
}
```

**解释：**

- `white-space: nowrap;`: 这是关键。它强制文本保持在单行显示。
- `overflow: hidden;`: 如果文本内容超出其容器的宽度，多余的部分将被隐藏。
- `text-overflow: ellipsis;`: 这会告诉浏览器在文本被截断的地方显示省略号。

**重要提示：** 为了使此方法生效，元素通常需要一个明确的 `width` (宽度) 定义，或者其父元素能限制其宽度（例如，在一个 flex 或 grid 布局中）。

## 多行文本溢出显示省略号 (CSS - 基于 WebKit)

```CSS
.multi-line-ellipsis {
  display: -webkit-box;          /* 启用类似 flexbox 的布局（旧版）*/
  -webkit-line-clamp: 3;         /* 指定显示的行数 */
  -webkit-box-orient: vertical;  /* 将盒子模型设置为垂直方向 */
  overflow: hidden;              /* 隐藏溢出的文本 */
  text-overflow: ellipsis;       /* 显示省略号 (…) */
}
```

**解释：**

- `display: -webkit-box;`: 这是实现行数限制的关键。虽然带有 `-webkit-` 前缀，但现代浏览器大多已经支持这种行为。
- `-webkit-line-clamp: 3;`: 这个属性指定了在截断文本前最多显示的行数。您可以将 `3` 修改为您期望的行数。
- `-webkit-box-orient: vertical;`: 这是 `-webkit-line-clamp` 能够正确工作所必需的。
- `overflow: hidden;` 和 `text-overflow: ellipsis;`: 这两个属性的作用与单行情况类似。不过，在使用 `-webkit-line-clamp` 时，`text-overflow: ellipsis;` 对于某些浏览器可能不是严格必需的，因为行数限制本身通常就意味着需要省略号。但为了更好的兼容性，建议加上。
