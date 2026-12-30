---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "cloneElement"
slug: react-clone-element
featured: false
draft: false
tags:
  - React
description: "调用 cloneElement 方法会基于 element 创建一个新的 React 元素，但新元素具有不同的 props 和 children："
---

## Reference

调用 `cloneElement` 方法会基于 `element` 创建一个新的 React 元素，但新元素具有不同的 `props` 和 `children`：

```JavaScript
const clonedElement = cloneElement(element, props, …children)
```

### **参数**

-   `element`：`element` 参数必须是一个有效的 React 元素。例如，它可以是一个类似 `<Something />` 这样的 JSX 节点，也可以是 `createElement` 调用的结果，或者也可以是另一个 `cloneElement` 调用的结果。
-   `props`：`props` 参数必须是一个对象或 `null`。如果传 `null`，克隆后的元素将保留所有原始的 `element.props`。否则，对于 `props` 对象中的每个 prop 属性，返回的元素将"优先"使用 `props` 中的值而不是 `element.props` 中的值。其余的 props 将从原始的 `element.props` 中填充。如果你传递 `props.key` 或者 `props.ref`，它们将替换原来的。
-   **可选** `…children`：零个或多个子节点。它们可以是任何 React 节点，包括 React 元素、字符串、数字、portals、空节点（`null`、`undefined`、`true` 和 `false`），和 React 元素数组。如果你不传递任何 `…children` 参数，则原始的 `element.props.children` 将被保留。

### **返回值**

`cloneElement` 返回一个具有一些属性的 React element 对象：

-   `type`：与 `element.type` 相同。
-   `props`：将 `element.props` 与你传递的 `props` 浅合并的结果。
-   `ref`：原始的 `element.ref`，除非它被 `props.ref` 覆盖。
-   `key`：原始的 `element.key`，除非它被 `props.key` 覆盖。

通常，你将从组件返回该元素或使其成为另一个元素的子元素。尽管你可以读取元素的属性，但最好在创建每个元素后将其视为不透明的，并且仅渲染它。

## 覆盖组件的 Props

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
      <List>
        {rows.map((row) => (
          <Row title={row.title} key={row.id} />
        ))}
      </List>
    </div>
  );
};

const List = ({ children }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div>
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

克隆 children 使得你很难判断数据如何流经你的应用。
