---
author: Marshall
pubDatetime: 2026-04-12T13:26:07Z
title: "ErrorBoundary(错误边界)"
slug: react-error-boundary
featured: false
draft: false
tags:
  - React
description: "默认情况下，如果应用程序在渲染过程中抛出错误，React 将从屏幕上删除其 UI。为了防止这种情况，你可以将 UI 的一部分包装到 错误边界 中。错误边界是一个特殊的组件，可让你显示一些备用 UI，而"
---

## React 中的 ErrorBoundary

默认情况下，如果应用程序在渲染过程中抛出错误，React 将从屏幕上删除其 UI。为了防止这种情况，你可以将 UI 的一部分包装到 **错误边界** 中。错误边界是一个特殊的组件，可让你显示一些备用 UI，而不是显示例如错误消息这样崩溃的部分。

要实现错误边界组件，需要提供 `static getDerivedStateFromError`，它允许你更新状态以响应错误并向用户显示错误消息。还可以选择实现 `componentDidCatch` 来添加一些额外的逻辑，例如将错误添加到分析服务。

```JavaScript
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    // 更新状态，以便下一次渲染将显示后备 UI。
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // 示例“组件堆栈”：
    //   在 ComponentThatThrows 中（由 App 创建）
    //   在 ErrorBoundary 中（由 APP 创建）
    //   在 div 中（由 APP 创建）
    //   在 App 中
    logErrorToMyService(error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      // 你可以渲染任何自定义后备 UI
      return this.props.fallback;
    }

    return this.props.children;
  }
}
```

目前还没有办法将错误边界编写为**函数式组件**。但是你不必自己编写错误边界类。例如，可以使用 `react-error-boundary` 包来代替。

## React Router 中的 ErrorBoundary

当在 loader、action 或组件渲染中引发异常时，将渲染错误路径 (`<Route errorElement>`)，而不是路由的正常渲染路径 (`<Route element>`)，并且通过 useRouteError 提供错误。

> 如果不想指定 React 元素（即 errorElement={<MyErrorBoundary />}），可以指定一个 ErrorBoundary 组件（即 ErrorBoundary={MyErrorBoundary}），React Router 将在内部调用 createElement。

```JavaScript
<Route  path="/invoices/:id"
  // if an exception is thrown here
  loader={loadInvoice}
  // here
  action={updateInvoice}
  // or here
  element={<Invoice />}
  // this will render instead of `element`
  errorElement={<ErrorBoundary />}
  />;

function Invoice() {
  return <div>Happy {path}</div>;
}

function ErrorBoundary() {
  let error = useRouteError();
  console.error(error);
  // Uncaught ReferenceError: path is not defined  return <div>Dang!</div>;
}
```

## Remix 中的 ErrorBoundary

在 Remix 中使用 ErrorBoundary 更简单，只需要实现实现 ErrorBoundary 然后 export 就可以了，并且还可以使用`useRouterError`Hook 可以获取错误堆栈

```JavaScript
import {
  isRouteErrorResponse,
  useRouteError,
} from "@remix-run/react";

export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <div>
        <h1>
          {error.status} {error.statusText}        </h1>
        <p>{error.data}</p>
      </div>
    );
  } else if (error instanceof Error) {
    return (
      <div>
        <h1>Error</h1>
        <p>{error.message}</p>
        <p>The stack trace is:</p>
        <pre>{error.stack}</pre>
      </div>
    );
  } else {
    return <h1>Unknown Error</h1>;
  }
}
```

## ErrorBoundary 的作用场景

在以下场景，ErrorBoundary 是无法捕获的

-   组件外的错误
-   异步代码的错误
-   事件函数的错误
-   ErrorBoundary 自身抛出的错误

因此，能被 ErrorBoundary 捕获的错误只有

-   发生在生命周期，并且是同步的情况下的错误
-   发生在 useEffect 或者 cleanup 内的同步错误

```JSX
const {
  createContext,
  Component,
  isValidElement,
  createElement,
  useContext,
  useState,
  useMemo,
  forwardRef,
  useEffect
} = React;

const { createRoot } = ReactDOM;

function Fallback({ error }) {
  return (
    <div role="alert" className="errorBoundaryWrapper">
      <p>Something went wrong</p>
      <pre style={{ color: "red" }}>{error.message}</pre>
    </div>
  );
}

const UseEffectErrorExample = () => {
  useEffect(() => {
    throw new Error(`
 const UseEffectErrorExample = () => {
  useEffect(()=>{
    throw new Error("")
  },[])
  return <div>UseEffectErrorExample</div>;
  `);
  }, []);
  return <div>UseEffectErrorExample</div>;
};

const UseEffectCleanUpErrorExample = () => {
  useEffect(() => {
    return () => {
      throw new Error(`
  useEffect(()=>{
    return ()=>{
    throw new Error("")
    }
  },[])
  `);
    };
  }, []);
  return (
    <div className="wrapper">
      UseEffectCleanUpErrorExample
      <pre>
        {`  useEffect(()=>{
    return ()=>{
      throw new Error("")
    }
  },[])
`}
      </pre>
    </div>
  );
};

const AsyncUseEffectErrorExample = () => {
  useEffect(() => {
    setTimeout(() => {
      throw new Error("Async useEffect Error");
    });
  }, []);
  return (
    <div className="wrapper">
      AsyncUseEffectErrorExample
      <pre>
        {` useEffect(() => {
    setTimeout(() => {
      throw new Error("Async useEffect Error");
    });
  }, []);`}
      </pre>
    </div>
  );
};

const EventErrorExample = () => {
  return (
    <div className="wrapper">
      EventErrorExample
      <button onClick={() => throw new Error("Event Error")}>
        click here to throw a Error
      </button>
      <pre>
        {`<div>
  EventErrorExample
  <button onClick={() => throw new Error("Event Error")}>click here to throw a Error</button>
</div>`}
      </pre>
    </div>
  );
};

const App = () => {
  const [hide, setHide] = useState(false);
  return (
    <>
      <ErrorBoundary FallbackComponent={Fallback}>
        <UseEffectErrorExample />
      </ErrorBoundary>
      <div
        style={{
          border: "1px solid black",
          paddingBlock: "10px"
        }}
      >
        <ErrorBoundary FallbackComponent={Fallback}>
          {!hide && <UseEffectCleanUpErrorExample />}
          <button
            onClick={() => {
              setHide(true);
            }}
          >
            click here to unmount
          </button>
        </ErrorBoundary>
      </div>

      <ErrorBoundary FallbackComponent={Fallback}>
        <AsyncUseEffectErrorExample />
      </ErrorBoundary>

      <ErrorBoundary FallbackComponent={Fallback}>
        <EventErrorExample />
      </ErrorBoundary>

      <div className="wrapper">
        该例子给ErrorBoundary加了一个参数selfThrowError,当它设置为true时，ErrorBoundary渲染时会自身抛出一个错误，这会导致UI无法正常渲染，代表ErrorBoundary是无法捕获自身错误的
        <pre>{`<ErrorBoundary FallbackComponent={Fallback} selfThrowError={true}>
    <UseEffectErrorExample />
</ErrorBoundary>`}</pre>
      </div>
      <div className="wrapper">
        如果错误发生在ErrorBoundary的作用域外，同时也是无法捕获的
        <pre>{`
throw new Error("this is a Error")
const App = () => {
  return (
    <>
      <ErrorBoundary FallbackComponent={Fallback}>
        <UseEffectErrorExample />
      </ErrorBoundary>
    <>
    )
}`}</pre>
      </div>
    </>
  );
};

const root = createRoot(document.getElementById("root"));

root.render(<App />);

// -------------------------------------
const ErrorBoundaryContext = createContext(null);

const initialState = {
  didCatch: false,
  error: null
};
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.resetErrorBoundary = this.resetErrorBoundary.bind(this);
    this.state = initialState;
  }
  static getDerivedStateFromError(error) {
    return {
      didCatch: true,
      error
    };
  }
  resetErrorBoundary() {
    const { error } = this.state;
    if (error !== null) {
      var _this$props$onReset, _this$props;
      for (
        var _len = arguments.length, args = new Array(_len), _key = 0;
        _key < _len;
        _key++
      ) {
        args[_key] = arguments[_key];
      }
      (_this$props$onReset = (_this$props = this.props).onReset) === null ||
      _this$props$onReset === void 0
        ? void 0
        : _this$props$onReset.call(_this$props, {
            args,
            reason: "imperative-api"
          });
      this.setState(initialState);
    }
  }
  componentDidCatch(error, info) {
    var _this$props$onError, _this$props2;
    (_this$props$onError = (_this$props2 = this.props).onError) === null ||
    _this$props$onError === void 0
      ? void 0
      : _this$props$onError.call(_this$props2, error, info);
  }
  componentDidUpdate(prevProps, prevState) {
    const { didCatch } = this.state;
    const { resetKeys } = this.props;

    // There's an edge case where if the thing that triggered the error happens to *also* be in the resetKeys array,
    // we'd end up resetting the error boundary immediately.
    // This would likely trigger a second error to be thrown.
    // So we make sure that we don't check the resetKeys on the first call of cDU after the error is set.

    if (
      didCatch &&
      prevState.error !== null &&
      hasArrayChanged(prevProps.resetKeys, resetKeys)
    ) {
      var _this$props$onReset2, _this$props3;
      (_this$props$onReset2 = (_this$props3 = this.props).onReset) === null ||
      _this$props$onReset2 === void 0
        ? void 0
        : _this$props$onReset2.call(_this$props3, {
            next: resetKeys,
            prev: prevProps.resetKeys,
            reason: "keys"
          });
      this.setState(initialState);
    }
  }
  render() {
    const {
      children,
      fallbackRender,
      FallbackComponent,
      fallback,
      selfThrowError
    } = this.props;
    if (selfThrowError) {
      throw new Error("ErrorBoundary自身抛出错误");
    }
    const { didCatch, error } = this.state;
    console.warn("捕获到错误：", error);
    let childToRender = children;
    if (didCatch) {
      const props = {
        error,
        resetErrorBoundary: this.resetErrorBoundary
      };
      if (isValidElement(fallback)) {
        childToRender = fallback;
      } else if (typeof fallbackRender === "function") {
        childToRender = fallbackRender(props);
      } else if (FallbackComponent) {
        childToRender = createElement(FallbackComponent, props);
      } else {
        throw error;
      }
    }
    return createElement(
      ErrorBoundaryContext.Provider,
      {
        value: {
          didCatch,
          error,
          resetErrorBoundary: this.resetErrorBoundary
        }
      },
      childToRender
    );
  }
}

function hasArrayChanged() {
  let a =
    arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : [];
  let b =
    arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : [];
  return (
    a.length !== b.length || a.some((item, index) => !Object.is(item, b[index]))
  );
}

function assertErrorBoundaryContext(value) {
  if (
    value == null ||
    typeof value.didCatch !== "boolean" ||
    typeof value.resetErrorBoundary !== "function"
  ) {
    throw new Error("ErrorBoundaryContext not found");
  }
  return true;
}

// -------------------------------------
```
