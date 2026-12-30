---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "DOM"
slug: dom
featured: false
draft: false
tags:
  - Browser
description: "DOM 是浏览器把 HTML 解析成的节点树，JS 靠它读写页面。节点类型、查找方式、批量操作和事件委托，是日常用得最多的四块。"
---

页面上的文字、按钮、图片，在 JS 里到底是什么？是一棵树上的节点。改 `textContent` 文字就变，`appendChild` 就多一个元素，删节点页面上就少一块。这棵树就是 DOM（Document Object Model）。

DOM 最初没有规范，是浏览器各自实现 JS 时长出来的东西，后来才由 WHATWG 维护成 Living Standard。理解它主要为了解决三类问题：怎么找到节点，怎么改节点，改完浏览器要付出什么代价。

## 节点不只有元素

DOM 树里每个东西都是节点（Node），常见四种：Document 节点是整棵树的根，Element 节点是标签，Text 节点是文字，Comment 节点是注释。

```html
<div id="box">Hello <span>World</span><!-- note --></div>
```

这个 div 下面有三个子节点：文本 "Hello "、span 元素、注释节点。`childNodes` 拿到的是全部三个，`children` 只拿元素，也就是 span 一个。遍历子节点时数对不上，多半是把文本节点算进去了，HTML 里换行和缩进也会产生文本节点。

判断节点类型看 `nodeType`：1 是元素，3 是文本，8 是注释，9 是 Document。写递归遍历 DOM 的代码时，这个判断躲不掉。

## 查找节点

找节点的方式很多，性能和语义各有取舍：

```js
document.getElementById("box");        // 按 id，最快
document.querySelector(".item.active"); // CSS 选择器，返回第一个
document.querySelectorAll(".item");     // 返回全部，静态 NodeList
document.getElementsByClassName("item"); // 动态 HTMLCollection
```

`querySelectorAll` 返回静态列表，查完之后 DOM 再变，列表不变。`getElementsByClassName` 返回动态集合，DOM 一变集合跟着变。循环里边遍历边删元素，用动态集合会跳过元素，这是个经典坑：删掉第 0 个，后面的往前挪一位，索引走到 1 时漏掉了原来第 1 个。批量删除先转成数组 `[...collection]`，或者用静态的 querySelectorAll。

日常写代码，querySelector 系列语义最清楚，性能差距在普通页面量级上测不出来。只有在高频循环里反复查找同一批节点时，才值得缓存结果或者换 getElementById。更常见的浪费是每次都重新查：事件处理里 `document.querySelector` 查十几次，不如开头查一次存变量。

## 改节点：创建、插入、删除

```js
const li = document.createElement("li");
li.textContent = "新条目";
list.appendChild(li);       // 插到末尾
list.prepend(li);           // 插到开头
li.remove();                // 删除自己
list.replaceChildren();     // 清空全部子节点
```

批量插入 1000 条数据，逐个 appendChild 会触发 1000 次 DOM 变更。浏览器通常会合并布局计算，不至于每次都重排，但是样式重算和布局的脏标记反复置位，开销实实在在。两种批量写法：

```js
// DocumentFragment：先在内存里拼好，一次插入
const frag = document.createDocumentFragment();
items.forEach((text) => {
  const li = document.createElement("li");
  li.textContent = text;
  frag.appendChild(li);
});
list.appendChild(frag);

// innerHTML：字符串拼好一次赋值
list.innerHTML = items.map((t) => `<li>${t}</li>`).join("");
```

innerHTML 写起来短，解析也快，但是两个坑要记住。一是 XSS：数据里有用户输入，拼进 innerHTML 等于直接执行其中的脚本标签和事件属性，必须转义或者用 textContent。二是 innerHTML 会销毁原有子节点，连带它们身上的事件监听和状态（输入框的值、滚动位置）一起没。只追加内容时用 `insertAdjacentHTML`，它不重建已有节点。

反过来，createElement 加 textContent 最安全，文字永远当文字处理。数据可信、结构简单时 innerHTML 更省事；数据来自用户或者接口，就老老实实走 textContent 或者框架的转义机制。React、Vue 的模板插值默认转义，绕过它用的 `dangerouslySetInnerHTML`、`v-html`，名字起得难看就是提醒别乱用。

## 属性和特性不是一回事

HTML 属性（attribute）和 DOM 特性（property）经常对不上。`input` 的 value 就是典型：

```html
<input id="name" value="初始值">
```

```js
const input = document.getElementById("name");
input.value = "改过的值";
input.getAttribute("value"); // 还是 "初始值"
input.value;                 // "改过的值"
```

attribute 是 HTML 里写的初始值，property 是节点当前的状态。表单提交、框架受控组件读的都是 property。自定义数据放 `data-*` 属性，用 `dataset` 读：

```js
el.dataset.userId; // 对应 data-user-id
```

class 操作用 classList 的 add/remove/toggle/contains，别自己拼 className 字符串，拼错一个空格就多出空类名，排查起来费劲。

## 事件：冒泡和委托

事件从目标节点往上冒泡到 document。列表有 1000 项，逐项绑 click 是 1000 个监听器；绑在父容器上靠冒泡处理，只需要 1 个，这叫事件委托：

```js
list.addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  console.log("clicked:", li.dataset.id);
});
```

委托的好处不只是省监听器，动态新增的条目不用重新绑事件。代价是判断逻辑要写对：`e.target` 是实际被点的最深节点，可能是 li 里面的 span，用 `closest` 往上找才是目标条目。还有些事件不冒泡，比如 focus、blur、mouseenter，委托不了，要么用 focusin/focusout 代替，要么老实逐个绑。

阻止冒泡用 `stopPropagation()`，阻止默认行为用 `preventDefault()`，两者别混：链接点击想阻止跳转是 preventDefault，点子元素不想触发父元素处理是 stopPropagation。

## DOM 操作的代价在哪

改 DOM 本身不贵，贵的是改完之后浏览器要重新算样式、布局、绘制。改一个元素的宽度，可能影响它后面所有兄弟元素的位置，整页布局重算一遍。节点上万的页面，一次全量重排能花几十毫秒，一帧 16.7ms 的预算直接爆掉。

所以大列表渲染的思路是减少节点数：虚拟列表只渲染可视区域的几十条，分页或者懒加载控制总量。框架的虚拟 DOM 解决的是另一件事，把多次状态变更合并成最少的 DOM 操作，它不减少最终节点数。节点数本身降不下来时，虚拟 DOM 也救不了布局开销。

最后一条边界：DOM API 是同步的，所有操作都在主线程上。批量改 DOM 时把读操作（offsetWidth 等）和写操作分开，先读后写，避免读写交替触发强制同步布局。这个坑在 CSSOM 和重排重绘里还会再碰到，根源都是同一件事：浏览器想把布局计算攒到一帧末尾批量做，同步读布局属性会把这个优化打断。
