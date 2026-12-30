---
author: Marshall
pubDatetime: 2026-04-12T13:26:05Z
title: "虚拟列表"
slug: react-virtual-list
featured: false
draft: false
tags:
  - React
description: "一万条数据直接渲染会卡死页面，虚拟列表只渲染可视区域那几十条。定高、不定高、动态高度三种情况分别怎么算。"
---

一个列表有一万条数据，直接渲染会发生什么？浏览器要创建一万个 DOM 节点，渲染时卡，渲染完滚动也卡，因为每次滚动都在对这一万个节点做布局和绘制。

先加载一部分、滚到底再加载一部分的懒加载能缓解首屏，但数据越积越多，回流重绘的开销只会越来越大，问题没有解决。

虚拟列表的思路其实很直接：可视区域只能看到几十条，那就只渲染这几十条，滚到哪渲染到哪。容器高度按全部数据撑开，滚动条看起来还是完整的。

## 元素定高

每条高度固定的话，实现比较简单。可视区域能放几条是确定的，只需要算出当前显示的起始索引和结尾索引。

假设每条高 50px，一共 100 条，可视区域高 500px，那么承载所有元素的容器高就是 5000px。下面的代码是核心逻辑：

```jsx
const handleScroll = (e) => {
  const scrollTop = e.currentTarget.scrollTop;
  const start = Math.floor(scrollTop / itemHeight);
  const end = Math.min(
    itemCount - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight)
  );
  setVisibleRange([start, end]);
};

<div
  style={{ height: `${containerHeight}px`, overflow: "auto" }}
  onScroll={handleScroll}
>
  <div style={{ height: `${totalHeight}px`, position: "relative" }}>
    {visibleItems.map((itemIndex) => (
      <div
        key={itemIndex}
        style={{
          position: "absolute",
          top: `${itemIndex * itemHeight}px`,
          height: `${itemHeight}px`,
          width: "100%",
        }}
      >
        {renderItem(itemIndex)}
      </div>
    ))}
  </div>
</div>
```

可以看出结构就三层：外层定高加 `overflow: auto` 负责滚动，中间层撑出总高度，元素用绝对定位摆到自己该在的位置。可视区域之外的元素根本不渲染，空白靠中间层的高度撑着。

但是这样写快速滚动的时候会出现空区域，因为 scroll 事件触发到重新渲染之间有延迟，这个时候滚动已经走过去了。解决办法是加缓冲区，上下各多渲染一屏。快速拖动滚动条的话还是可能短暂白屏，这个就只能用骨架屏兜底了。

## 元素不定高

不定高麻烦在三个地方：

- 开始时不知道容器总高度是多少
- 元素的 top 不能用 index × height 算
- 起始索引不能用 scrollTop / itemHeight 算

思路是先预估一个高度，渲染出来之后测量真实高度缓存起来，再更新预估值，每次可视元素变化时重复这个步骤。查找起始索引的时候，对缓存的高度数组做二分查找。

预估高度有个坑：估得比真实高度大，渲染出来的条目就少，可能占不满可视区域，出现白屏。所以预估值宁可设小一点，多渲染几条无非多几个节点，体验上划算。

## 元素高度还会变

上面两种情况都是渲染完高度就固定了。实际还有更麻烦的：元素里有异步加载的图片，加载完高度变了；或者窗口宽度变化，文本换行，高度跟着变。微博那种信息流就是这样。

这个时候要监听元素高度变化，变了就更新缓存。用哪个 API？浏览器有两个：MutationObserver 和 ResizeObserver。MutationObserver 兼容性好些，但是它监听的是 DOM 变化，高度变化不一定伴随 DOM 变化；ResizeObserver 直接监听尺寸，语义更对，兼容性差一点可以用 polyfill 补。实际选 ResizeObserver。

在不定高的基础上加一个监听器就行：

```jsx
useEffect(() => {
  const observer = new ResizeObserver((entries) => {
    const newHeights = [...itemHeights];
    entries.forEach((entry) => {
      const index = itemRefs.current.indexOf(entry.target);
      newHeights[index] = entry.contentRect.height;
    });
    if (!isEqual(newHeights, itemHeights)) {
      setItemHeights(newHeights);
    }
  });
  // 只监听当前可视的元素
  visibleItems.forEach((item) => {
    const ref = itemRefs.current[item.index];
    if (ref) observer.observe(ref);
  });
  return () => observer.disconnect();
}, [visibleItems, itemHeights]);
```

高度缓存更新之后，总高度和每个元素的 top 都跟着重算，滚动位置就不会跳。

## 用 IntersectionObserver 代替 scroll

再来看看另一个思路。scroll 事件触发很频繁，要节流；IntersectionObserver 是异步的，不随滚动同步触发，开销小很多。

做法是在可视列表的上下各放一个占位元素，观察它们有没有进入可视区域。快到底了就往列表里 push 下一条、删掉第一条，反之亦然。配合 ResizeObserver，同样能做不定高。

但是这个方案有个没修的坑：预估高度不能设太大，否则 IntersectionObserver 会疯狂触发。还有一个问题是它一次只挪一条，快速滚动时跟不上，scroll 方案直接算索引反而更稳。真要上生产，scroll 加节流或者直接用库更省心。

## 第三方库

自己写主要是理解原理，实际项目里一般用现成的：

- [react-window](https://github.com/bvaughn/react-window)：老牌，定高不定高都支持
- [ahooks useVirtualList](https://ahooks.js.org/zh-CN/hooks/use-virtual-list)：hook 形式，接入方便
- [Arco Design List](https://arco.design/react/components/list)：组件库自带无限长列表

选哪个看项目已经在用什么。已经有组件库的用组件库的，没有的话 react-window 最稳。
