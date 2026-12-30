---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "文本溢出显示省略号"
slug: text-overflow-ellipsis
featured: false
draft: false
tags:
  - CSS
description: "单行省略号要三行 CSS 配合，多行靠 -webkit-line-clamp。flex 布局里不生效多半是缺了 min-width: 0。"
---

列表里标题太长，撑破容器或者把后面的按钮挤没。常见处理是截断加省略号，单行和多行是两套写法，坑也各不相同。

## 单行省略号

三行 CSS 缺一不可：

```css
.single-line-ellipsis {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

`white-space: nowrap` 禁止换行，文本在一行里无限变长；`overflow: hidden` 把超出容器的部分切掉；`text-overflow: ellipsis` 在切口处补上省略号。少了 nowrap，文本直接换行，没有溢出可言；少了 overflow hidden，text-overflow 不生效，因为它只在内容溢出且被裁剪时才画省略号。

前提是元素宽度得受限。块级元素默认占满父容器宽度，天然受限；但是元素本身没有宽度约束、父容器又被内容撑开时，文本永远不溢出，省略号永远不出现。写了三行没效果，先查宽度到底有没有被限制住。

## flex 里的 min-width 坑

单行省略号最常见的翻车场景是 flex 布局。标题在 flex 容器里，右边跟一个固定宽度的按钮，标题写了省略号三件套，结果还是把按钮挤出去了。

原因是 flex 子元素的 `min-width` 默认是 `auto`，等于内容最小宽度，子元素不肯缩到内容以下，溢出就发生了，overflow hidden 根本没机会裁。补一行就好：

```css
.title {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

grid 里是同样的道理，`grid-template-columns: 1fr auto` 时 1fr 那列的最小宽度也是内容宽度，要写 `minmax(0, 1fr)` 或者给子元素 `min-width: 0`。凡是省略号在 flex、grid 里不生效，先查 min-width。

## 多行省略号

卡片摘要显示三行、超出截断，用 line-clamp：

```css
.multi-line-ellipsis {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
}
```

名字带 -webkit 前缀，看着像私有属性，其实 Chrome、Firefox、Safari 都支持这套写法，是事实标准。`-webkit-line-clamp: 3` 是行数，改数字就行。`display: -webkit-box` 和 `-webkit-box-orient: vertical` 是配套的，少一个都不工作。这套写法不需要 `text-overflow: ellipsis`，省略号由 line-clamp 自己画。

标准版的 `line-clamp` 属性也在推进中，支持情况还不齐，现阶段写 -webkit 版本最稳。还有一个细节：line-clamp 截断的是行数，容器高度如果写死了且小于三行行高，文本会被硬切，省略号可能看不见。高度交给内容决定，或者按行高算好再写。

## 截断之后怎么办

省略号把信息藏起来了，得给个查看全文的入口。最省事的是 `title` 属性，鼠标悬停显示完整文本：

```html
<p class="single-line-ellipsis" title="完整的标题文本">完整的标题文本</p>
```

title 在移动端没有悬停，基本等于没有。移动端或者重要信息，点进详情页看全文才是正路，列表里截断只是为了排版整齐。

## CSS 截断和 JS 截断怎么选

另一种做法是 JS 按字符数截断，比如标题超过 20 个字就切掉加省略号。两种截断的判断标准完全不同：CSS 按容器宽度截，容器 300px 能放 15 个汉字就显示 15 个，容器拉宽到 600px 自动显示更多，响应式不用写任何代码；JS 按字数截，容器多宽都只显示 20 个字，宽屏上留一大片空白，窄屏上照样溢出。

所以纯展示场景 CSS 截断完胜。JS 截断只在需要精确控制内容时才有意义，比如截断后要拼上「展开」按钮、要保证截断点落在完整词语上、或者截断结果要发给后端存起来。还有一种情况是多行截断要兼容老浏览器、line-clamp 用不了，JS 量高度逐字删是最后的兜底，性能差，列表一长就卡，现在基本用不上。

还有两个边界。一是省略号占宽度，容器只比文本宽一点点时，可能只截掉一个字却补上三个点的宽度，看着反而更挤，这种临界情况靠设计留白解决，CSS 没办法。二是截断对无障碍不友好，屏幕阅读器读到的还是完整文本，这点倒是好事；但是视觉上被截掉的内容如果没有任何入口，等于对普通用户不存在，写之前先确认这段文本能不能丢。
