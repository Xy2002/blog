---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "cloneElement"
slug: react-clone-element
featured: false
draft: false
tags:
  - React
description: "List 想给每个 Row 注入高亮状态，但 Row 是调用方传进来的 children，cloneElement 拿原元素复制一份并覆盖 props。"
---

`List` 内部维护着当前选中的下标，`Row` 是调用方以 `children` 的形式传进来的。问题在于，调用方写 `<Row title="Row 1" />` 的时候并不知道哪一行该高亮，这个状态只存在于 `List` 里面。

这个时候其实有几条路：让调用方自己算好 `isHighlighted` 再传，或者 `List` 不收 `children`、改收数据数组自己渲染。还有一条路是 `List` 拿到现成的元素，复制一份，往里面塞一个新 prop，这就是 `cloneElement` 干的事。

## 给 children 注入 props

思路一句话：原元素不动，基于它生成一个新元素，props 做浅合并，新传的值覆盖旧值。

下面的代码把 3 行数据渲染成 `Row` 传给 `List`，`List` 用 `Children.map` 遍历，再对每个 child 调用 `cloneElement` 注入 `isHighlighted`：

```jsx
import { Children, cloneElement, useState } from 'react';

function List({ children }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div>
      {Children.map(children, (child, index) =>
        cloneElement(child, { isHighlighted: index === selectedIndex })
      )}
      <button onClick={() => setSelectedIndex(i => (i + 1) % 3)}>
        next
      </button>
    </div>
  );
}

function Row({ title, isHighlighted }) {
  return <div className={isHighlighted ? 'Row highlighted' : 'Row'}>{title}</div>;
}

// 调用方
<List>
  <Row title="Row 1" />
  <Row title="Row 2" />
  <Row title="Row 3" />
</List>
```

可以看出，调用方只写了 `title`，`isHighlighted` 是 `List` 后加的。`title` 没有被覆盖，因为合并规则是逐个 prop 来比：新对象里有的用新值，没有的从原元素的 props 里补。传 `null` 作为第二个参数的话，则是原样保留全部 props，克隆出来和原来没区别。

但是要注意合并只是浅的。原元素上有 `className="Row"`，克隆时传 `className="highlighted"`，结果就只剩 `highlighted`，不会自动拼成 `"Row highlighted"`。想保留就得先读出原值自己拼，这个时候代码就开始依赖 child 的内部 props 了，耦合也就跟着来了。

## 换掉 children 和 key、ref

再来看看第三个参数。`cloneElement(element, props, ...children)` 后面可以跟零个或多个子节点，传了就整体替换原元素的 children，不传则保留原来的。

下面的代码给一个按钮元素换了文案，顺便把 `disabled` 打开：

```jsx
const button = <button>提交</button>;
const disabledButton = cloneElement(button, { disabled: true }, '处理中…');
```

这个时候新元素渲染出来是禁用状态的「处理中…」，`type` 还是 `button`，没有变。其实 `cloneElement` 返回的就是一个普通 React element 对象，`type` 与原元素相同，变的只有 props、key 和 ref。

key 和 ref 的规则也一样：默认沿用原元素的，props 里传了 `key` 或 `ref` 就替换掉。这一点在列表里比较敏感，如果克隆时随手换了 key，React 会把这一行当成新组件卸载重挂，行内部的 state 就丢了。所以没特殊理由不要在克隆时动 key。

## child 不是元素的时候

上面的例子默认 child 都是元素，但是 `children` 里完全可能混着字符串、数字、`null` 或条件渲染留下的 `false`。`cloneElement` 的第一个参数必须是有效的 React 元素，传字符串进去会直接报错。

如果用 `isValidElement` 先挡一下的话，写法是这样的：

```jsx
{Children.map(children, (child, index) =>
  isValidElement(child)
    ? cloneElement(child, { isHighlighted: index === selectedIndex })
    : child
)}
```

可以看出，文本节点原样返回，元素节点才克隆。但是下标这时候还对不对得上要想清楚：如果中间夹了一个 `null`，`index` 照样递增，`selectedIndex` 指向的可能就不是预期的那一行了。空节点算不算一行，这个约定得在组件 API 里定死，不能靠克隆逻辑顺带决定。

还有一层边界：`cloneElement` 只能改直接子元素。调用方把 `Row` 包进一层 `<div>` 或者自定义的 `Wrapper` 里，注入的 `isHighlighted` 就落在了 `Wrapper` 头上，`Row` 根本收不到，而且不会报错，只是高亮悄悄失效。这种失效方式其实是最难查的。

## 和 render prop、Context 比

替代方案先说 render prop。`List` 不收现成的元素，改收一个函数，把选中状态交出去：

```jsx
<List>
  {({ selectedIndex }) =>
    rows.map((row, i) => (
      <Row key={row.id} title={row.title} isHighlighted={i === selectedIndex} />
    ))
  }
</List>
```

这个时候数据流是明摆着的，`isHighlighted` 从哪来、传给谁，一眼能看完。代价是调用方写法变啰嗦。

再来看看 Context。`List` 把 `selectedIndex` 放进 Context，`Row` 自己 `useContext` 读取，包多少层包装都不怕。但是 `Row` 就此和 `List` 绑死，脱离 `List` 单独用要么报错要么给默认值，而且选中行变化时全部 `Row` 都会重渲染，行数上了几百行才需要操心，3 行的时候无所谓。

判断其实不复杂：组件库里给直接子元素注入少量状态、且子元素类型可控时，`cloneElement` 写法最省；数据流需要被调用方看清、或者子元素可能被包装时，render prop 更稳；层级深、状态要跨多层传递时才轮到 Context。

## 坑在哪

克隆 children 最大的问题是数据流变隐形。读调用方的代码，只看到 `<Row title="Row 1" />`，看不出它还会收到 `isHighlighted`；读 `Row` 的代码，又看不出这个 prop 是谁给的。两边都要翻到 `List` 的实现里才能对上。

所以适用边界划清楚：注入的 prop 少、子元素是直接子级、类型约定写在文档里，这个时候用 `cloneElement` 没问题。注入的 prop 一多，或者开始读 child 原有的 props 做拼接，就该换 render prop 了，别在克隆上继续叠逻辑。
