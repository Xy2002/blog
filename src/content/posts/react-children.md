---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Children"
slug: react-children
featured: false
draft: false
tags:
  - React
description: "Fiber 既是一种数据结构，也是一种架构，它允许 React 能够： Children 允许你处理和转化作为 children 的 JSX。"
---

`Children` 允许你处理和转化作为 `children` 的 JSX。

```JavaScript
const mappedChildren = Children.map(children, child =>
  <div className="Row">
    {child}
  </div>
);
```

-   `Children.count(children)` 可以获取`children`中的节点数量。
-   `Children.forEach(children, fn, thisArg?)` 可以为每个`children`中的每个子节点执行一段代码。
-   `Children.map(children, fn, thisArg?)` 可以对`children`中的每个子节点进行映射或转换。
-   `Children.only(children)` 能够断言`children`代表一个 React 元素。
-   `Children.toArray(children)` 能够通过`children`创建一个数组。

## 注意事项

-   在**`Children.forEach`** 和 **`Children.forEach`** 中，空节点（`null`，`undefined` 以及布尔值），字符串，数字和 React 元素 都会被统计为单个节点。**在遍历统计的过程中，React 元素不会被渲染，所以其子节点不会被统计**。Fragment 也不会被统计。对于数组，它本身也不会被统计，但其中的元素遵循上述规则
-   **`Children.map(children, fn, thisArg?)`\*\***：**如果你在 `fn` 中返回了一个具有 key 的元素或者元素数组，**各个元素的 key 将自动与其在\*\* **`children`** **中对应的原始项的 key 绑定**。当你在 `fn` 中返回了一个包含了多个元素的数组时，其中的每个元素的 key 都需要保证在这个数组中是独一无二的。
-   **`Children.only`\*\***：\*\*如果传入一个数组（比如 `Children.map` 的返回值）作为 `children`，那么这个方法会抛出异常。也就是说，这个方法强制要求 `children` 是一个 React 元素，而不是一个元素数组。
-   **`Children.toArray`\*\***:** 空节点（`null`，`undefined` 以及 布尔值）将在返回的数组中被忽略掉。**返回的元素的 key 将根据原始元素的 key 和其嵌套层级与位置进行计算得到\*\*。这保证了扁平化数组时不会更改原本的行为。

## 用法

在[cloneElement](https://fe-traning.feishu.cn/wiki/DgHVwo8ztiqW4hkFQBDcETm3ncN?table=tbllPubfKXpCQU2D&view=vewuKIwtNa) 的例子中，用到了 Children，这里利用这个例子进行扩展来展示 Children 的各个 api

```JSX
const { createRoot } = ReactDOM;
const { Children, cloneElement, useState } = React;

const rows = [
  { title: "Row 1", id: 1 },
  { title: "Row 2", id: 2 },
  { title: "Row 3", id: 3 }
];

const App = () => {
  return (
    <div
      style={{
        border: "1px solid black",
        padding: "20px"
      }}
    >
      <p>
        children为：
        <pre>{`rows.map((row) => (
    <Row title={row.title} key={row.id} />
))`}</pre>
      </p>

      <p>
        Row的代码为：
        <pre>{`const Row = ({ title, isHighlighted }) => {
  return (
    <div className={["Row", isHighlighted ? "RowHighlighted" : ""].join(" ")}>
      {title}
    </div>
  );
};`}</pre>
      </p>

      <List>
        {rows.map((row) => (
          <Row title={row.title} key={row.id} />
        ))}
      </List>

      <h1>通过Children.only断言 children 是否代表 一个 React 元素</h1>
      <pre>{`Children.only(<><div>react element1</div><div>react element2</div></>) // will return children
Children.only([<div>react element1</div>,<div>react element2</div>]) // will throw a error`}</pre>

      {Children.only(
        <>
          <div>react element1</div>
          <div>react element2</div>
        </>
      )}
    </div>
  );
};

const List = ({ children }) => {
  const result = [];

  Children.forEach(children, (child, index) => {
    result.push(child);
    result.push(<hr key={index} />);
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div>
      <h1>children数量: {Children.count(children)} </h1>
      <pre>{"Children.count(children)"}</pre>

      <h1>通过Children.map转换children</h1>
      <pre>{`Children.map(children, (child, index) =>
    cloneElement(child, {
    isHighlighted: index === selectedIndex
}))`}</pre>
      {Children.map(children, (child, index) =>
        cloneElement(child, {
          isHighlighted: index === selectedIndex
        })
      )}
      <button
        onClick={() => {
          setSelectedIndex((i) => (i + 1) % Children.count(children));
        }}
        style={{
          height: "40px",
          width: "100%",
          fontSize: "24px"
        }}
      >
        next
      </button>

      <h1>通过Children.foreach给Row添加分割线</h1>
      <pre>
        {`const result = [];
Children.forEach(children, (child, index) => {
    result.push(child);
    result.push(<hr key={index} />);
});`}
      </pre>
      {result}

      <h1>通过Children.toArray将children顺序反转</h1>
      <pre>{`Children.toArray(children).reverse()`}</pre>
      {Children.toArray(children).reverse()}
    </div>
  );
};

const Row = ({ title, isHighlighted }) => {
  return (
    <div className={["Row", isHighlighted ? "RowHighlighted" : ""].join(" ")}>
      {title}
    </div>
  );
};

const root = createRoot(document.getElementById("root"));

root.render(<App />);```
