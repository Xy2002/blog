---
author: Marshall
pubDatetime: 2026-04-12T13:27:38Z
title: "useId"
slug: react-useid
featured: false
draft: false
tags:
  - React
description: "useId是一个 React Hook，用于生成可以传递给可访问性属性的唯一 ID。"
---

`useId`是一个 React Hook，用于生成可以传递给可访问性属性的唯一 ID。

-   `useId`返回与此特定组件中的此特定调用关联的唯一 ID 字符串
-   `useId`是一个 Hook，因此您只能**在组件的顶层**或您自己的 Hook 中调用它。您不能在循环或条件内调用它。如果需要，请提取一个新组件并将状态移入其中。
-   `useId` 不应该用于生成 List 中的 key

## 用处

这在 HTML 可访问性属性（如 `aria-describedby`）中非常有用，它允许你指定两个标签是彼此相关的。例如，你可以指定一个元素（如输入）由另一个元素（如段落）描述。

```JavaScript
import { useId } from 'react';

function PasswordField() {
  const passwordHintId = useId();
  return (
    <>
      <label>
        Password:
        <input
          type="password"
          aria-describedby={passwordHintId}
        />
      </label>
      <p id={passwordHintId}>
        The password should contain at least 18 characters
      </p>
    </>
  );
}
```

在常规的 HTML 可以这么写:

```JavaScript
<label>
  Password:
  <input
    type="password"
    aria-describedby="password-hint"
  />
</label>
<p id="password-hint">
  The password should contain at least 18 characters
</p>
```

但是，在 React 中，像这样硬编码 ID 并不是一个好的做法。一个组件可以在页面上多次呈现，但 ID 必须是唯一的，所以最好使用 useId 去生成 ID
