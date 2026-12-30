---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "createPortal"
slug: react-create-portal
featured: false
draft: false
tags:
  - React
description: "createPortal 可以将 JSX 作为 children 渲染至 DOM 的不同部分。"
---

`createPortal` 可以将 JSX 作为 children 渲染至 DOM 的不同部分。

```JavaScript
<div>
  <SomeComponent />
  {createPortal(children, domNode, key?)}
</div>
```

## **参数**

-   `children`：React 可以渲染的任何内容，如 JSX 片段（`<div />` 或 `<SomeComponent />` 等等）、Fragment（`<>…</>`）、字符串或数字，以及这些内容构成的数组。
-   `domNode`：某个已经存在的 DOM 节点，例如由 `document.getElementById()` 返回的节点。在更新过程中传递不同的 DOM 节点将导致 portal 内容被重建。
-   **可选参数** `key`：用作 portal key 的独特字符串或数字。

## **返回值**

`createPortal` 返回一个可以包含在 JSX 中或从 React 组件中返回的 React 节点。如果 React 在渲染输出中遇见它，它将把提供的 `children` 放入提供的 `domNode` 中。

portal 中的事件传播遵循 React 树而不是 DOM 树。例如点击 `<div onClick>` 内部的 portal，将触发 `onClick` 处理程序。如果这会导致意外的问题，请在 portal 内部停止事件传播，或将 portal 移动到 React 树中的上层。

```JavaScript
import { createPortal } from 'react-dom';

function MyComponent() {
  return (
    <div style={{ border: '2px solid black' }}>
      <p>这个子节点被放置在父节点 div 中。</p>
      {createPortal(
        <p>这个子节点被放置在 document body 中。</p>,
        document.body
      )}
    </div>
  );
}
```

```JSX
const { createRoot, createPortal } = ReactDOM;
const { useState } = React;
const App = () => {
  return (
    <div className="app">
      <div className="container">
        <NoPortalModal />
      </div>

      <div className="container">
        <PortalModal />
      </div>
    </div>
  );
};

const NoPortalModal = () => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button onClick={() => setShowModal(!showModal)}>
        打开模态框（没有使用Portal）
      </button>
      {showModal && <div className="modal">这是一个模态框</div>}
    </>
  );
};

const PortalModal = () => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button onClick={() => setShowModal(!showModal)}>
        打开模态框（使用Portal）
      </button>
      {showModal &&
        createPortal(
          <div className="modal">这是一个模态框</div>,
          document.body
        )}
    </>
  );
};
const root = createRoot(document.getElementById("root"));

root.render(<App />);
```
