---
author: Marshall
pubDatetime: 2026-05-20T14:08:00Z
title: "useInsertionEffect"
slug: react-useinsertioneffect
featured: false
draft: false
tags:
  - React
description: "运行时往 head 里塞 style 标签，塞晚了样式会闪。useInsertionEffect 在 layout effect 之前注入，是给 CSS-in-JS 库作者用的。"
---

CSS-in-JS 库运行时生成样式，要把 `<style>` 标签塞进 DOM。塞的时机不对会出问题：组件已经渲染出来、浏览器也量过布局了，这个时候再插入样式，浏览器得重新算一遍样式和布局，慢不说，画面还可能闪一下没样式的样子。

三个 effect 的执行顺序是固定的：useInsertionEffect 最早，在任何 layout effect 之前；然后是 useLayoutEffect，DOM 更新完、浏览器绘制前；最后 useEffect，绘制之后。注入样式这件事要赶在别人读布局之前，所以位置只能是第一个。这个 hook 其实就是为 CSS-in-JS 库作者特意加的，业务代码里基本用不上，写样式还是 useEffect 或 useLayoutEffect。

## 注入动态样式

CSS-in-JS 常见的做法有三种：编译时静态提取成 CSS 文件、内联 style、运行时注入 `<style>` 标签。前两种是推荐组合，静态的走文件，动态的走内联。运行时注入不推荐，原因有两个：一是频繁插入会让浏览器反复重算样式，这个解决不了；二是注入时机错了会特别慢，这个正是 useInsertionEffect 能解决的。

如果用的库必须运行时注入的话，下面的代码是注入的写法：

```js
// 在 CSS-in-JS 库内部
const isInserted = new Set();

function useCSS(rule) {
  useInsertionEffect(() => {
    if (!isInserted.has(rule)) {
      isInserted.add(rule);
      document.head.appendChild(getStyleForRule(rule));
    }
  });
  return rule;
}

function Button() {
  const className = useCSS('.btn { color: red; }');
  return <div className={className} />;
}
```

可以看出用了一个 Set 去重：同一条规则只插入一次，100 个 Button 用同一套样式，head 里也只有一份。没有这个去重，每次挂载都 append 一份，样式表越涨越大，重算越来越慢。

参数和普通 effect 一样，setup 加可选的 dependencies，依赖变化时先 cleanup 再 setup，组件卸载时跑 cleanup。区别在下面几个限制。

## 几个硬限制

- 不能在里面更新 state。setup 里调 setState 会报错，它只管往 DOM 里塞东西。
- 执行时 ref 还没挂上，读不到 DOM 节点。想量尺寸、读布局，去 useLayoutEffect。
- 它可能在 DOM 更新之前跑，也可能之后，不能假设某个具体时机。
- 只在客户端运行，服务端渲染不执行。SSR 场景下样式要靠服务端另外收集，hydration 时对齐。
- cleanup 和 setup 是逐个组件交错执行的，和其他 effect 先全部 cleanup、再全部 setup 的顺序不一样。依赖这个顺序写逻辑会踩坑。

再来看看一个实际的例子。styled-components 里本来用了这个 hook，后来被移除了，相关 PR 是 Fix createGlobalStyle not removing styles on unmount。看标题是全局样式在组件卸载时没有被移除，cleanup 没生效。库作者都踩过这个坑，说明交错执行和卸载清理这块确实容易出问题，业务代码更没必要碰。

## 什么时候才轮到它

判断其实很简单：是不是在写一个 CSS-in-JS 库、且必须运行时注入 `<style>`。两个条件都满足，用 useInsertionEffect 注入；只是组件里要动态改样式，内联 style 或 useLayoutEffect 就够了。能静态提取的样式尽量静态提取，运行时注入的性能账永远要还，useInsertionEffect 只是把账还得不那么难看。
