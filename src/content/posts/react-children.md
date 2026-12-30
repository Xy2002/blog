---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "React.Children"
slug: react-children
featured: false
draft: false
tags:
  - React
description: "children 可能是单个元素、数组、字符串或 null，React.Children 提供 map、count、toArray 等方法统一处理这种不确定的结构。"
---

`List` 组件收到的 `children` 长什么样，其实取决于调用方怎么写。传 3 个 `Row`，它是一个数组；只传 1 个 `Row`，它就是单个元素，不再是数组；中间夹一句文字或者一个条件渲染的 `false`，结构又变了。

这个时候直接写 `children.map(...)` 就会在单个元素时报错，因为元素对象上没有 `map` 方法。`React.Children` 这一组工具就是用来抹平这种不确定性的：不管传进来的是单个节点还是数组，都按统一方式遍历。

## map 和 count

思路一句话：把 children 当作不透明结构，用 `Children.map` 遍历转换，用 `Children.count` 数节点。

下面的代码沿用高亮列表的例子，3 行 `Row` 传进来，`List` 遍历时给每行注入 `isHighlighted`，顺便显示总数：

```jsx
import { Children, cloneElement, useState } from 'react';

function List({ children }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div>
      <p>共 {Children.count(children)} 行</p>
      {Children.map(children, (child, index) =>
        cloneElement(child, { isHighlighted: index === selectedIndex })
      )}
      <button
        onClick={() =>
          setSelectedIndex(i => (i + 1) % Children.count(children))
        }
      >
        next
      </button>
    </div>
  );
}
```

可以看出，哪怕调用方只传 1 行，`Children.map` 也照常工作，回调收到那唯一的一个 child。但是计数有个坑：`Children.count` 把 `null`、`undefined` 和布尔值都算作一个节点。传进来 3 个 `Row` 加一个条件渲染的 `false`，count 是 4 不是 3，上面取模的下标就可能指向一个根本不存在的行。字符串和数字也各算一个节点，元素内部的子节点则不算，遍历只到直接子级为止。

还有 key 的处理。`Children.map` 的回调如果返回带 key 的元素，React 会把返回元素的 key 和原始 child 的 key 绑定起来，保证转换前后身份对应。如果回调返回的是一个元素数组，数组里每个元素的 key 还得在数组内部唯一，这个时候漏写 key 就会收到警告。

## forEach 和 toArray

再来看看 `Children.forEach`，它和 `map` 的遍历规则一样，区别只是不收集返回值。适合往外部数组里拼东西，比如在每行之间插一条分割线：

```jsx
const result = [];
Children.forEach(children, (child, index) => {
  result.push(child);
  result.push(<hr key={index} />);
});
```

这个时候 3 行会拼出 6 个节点，行和分割线交替。但是最后一行后面也多了一条分割线，要去掉还得自己判断下标。其实这种拼装用 `map` 返回数组再处理往往更顺，`forEach` 更适合纯副作用，比如遍历时收集每个 child 的某个 prop 做统计。

`Children.toArray` 则是把 children 变成一个真正的数组，之后就能用 `reverse`、`filter` 这些数组方法。下面的代码把行序倒过来渲染：

```jsx
{Children.toArray(children).reverse()}
```

可以看出，`toArray` 和 `count` 对空节点的态度正好相反：`null`、`undefined`、布尔值在 `toArray` 的结果里会被直接丢掉。3 个 `Row` 加一个 `false`，`count` 给 4，`toArray` 的长度给 3。两个方法混着用的时候，这个不一致就是 bug 的来源。另外 `toArray` 会根据原始 key 和嵌套位置重新计算每个元素的 key，扁平化之后身份还能对上，不用手动补 key。

## only：只允许一个子元素

有些组件的约定是只收一个子元素，比如一个触发器组件，children 就是那个按钮。这个时候可以用 `Children.only` 做断言：

```jsx
const child = Children.only(children);
```

传单个元素进来，它把元素原样返回；传数组进来，哪怕数组里只有 1 个元素，也会直接抛错。`Children.map` 的返回值是数组，拿它喂 `only` 同样抛错。

但是有个边界容易误会：把两个 `div` 包进 Fragment 再传，`only` 是通过的，因为 Fragment 本身是一个元素。它断言的是「恰好一个元素节点」，不是「恰好一个 DOM 节点」。约定想表达的是后者时，`only` 其实挡不住。

## 和数组 prop、render prop 比

如果不用 `Children` 的话，另一条路是组件根本不收 children，改收数据数组，自己负责渲染每一行：

```jsx
<List rows={rows} renderRow={(row, i) => <Row {...row} />} />
```

这个时候数据结构完全确定，没有单个还是数组的问题，key、计数、排序都是普通数组操作。代价是调用方不能再用 JSX 声明式地写行内容，灵活性差一截。组件库对外暴露 API 时，children 写法对调用方更友好；业务组件内部传数据时，数组 prop 更省心。

再来看看手写判断：`Array.isArray(children) ? children : [children]`，再自己过滤空节点、处理 key。能写，但是空节点算不算数、key 怎么保持稳定这些细节全要自己兜，写漏一处就是隐蔽 bug。`Children` 工具的价值其实就在把这些细节收拢了。

判断可以这么分：组件 API 以 children 为入口、需要遍历或计数时，用 `Children` 一组方法；数据本来就在手里、行内容由组件自己决定时，直接收数组 prop，别绕 children 这一圈。

## 坑在哪

`Children` 遍历的只是直接子级，Fragment 内部、包装组件内部的节点都不会被展开，计数和注入都会停在表面一层。调用方多包一层，`count` 数到的就是 1 个包装元素，注入的 props 也落在包装上，不报错、只是不生效。

再加上 `count` 和 `toArray` 对空节点口径不一致，这组工具用之前得先把约定定死：空节点算不算一行、子元素能不能被包装。约定不清的时候，问题不会以报错的形式出现，只会以高亮错位、计数对不上的形式出现。
