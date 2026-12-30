---
author: Marshall
pubDatetime: 2026-04-12T13:25:43Z
title: "新旧Context"
slug: react-context-old-vs-new
featured: false
draft: false
tags:
  - React
description: "通过给 MessageList（context 的生产者）添加 childContextTypes 和 getChildContext，React 自动向下传递信息，子树上的所有组件（在这个例子中是 "
---

> React 16.3 中 引入了 新版本的 Context

## Legacy Context

```JavaScript
import PropTypes from "prop-types";

class Button extends React.Component {
    render() {
        return (
            <button style={{ background: this.context.color }}>
                {this.props.children}
            </button>
        );
    }
}

Button.contextTypes = { color: PropTypes.string };

class Message extends React.Component {
    render() {
        return (
            <div>
                {this.props.text}
                <Button>Delete</Button>
            </div>
        );
    }
}

class MessageList extends React.Component {
    getChildContext() {
        return { color: "purple" };
    }
    render() {
        const children = this.props.messages.map((message) => (
            <Message text={message.text} />
        ));
        return <div>{children}</div>;
    }
}

MessageList.childContextTypes = { color: PropTypes.string };
```

通过给 `MessageList`（context 的生产者）添加 `childContextTypes` 和 `getChildContext`，React 自动向下传递信息，子树上的所有组件（在这个例子中是 `Button`）可以通过定义 `contextTypes` 来访问 context。

如果 `contextTypes` 没有被定义，`context` 就会是个空对象。

## Context

### **`createContext(defaultValue)`**

#### **Props**

-   `defaultValue`：当在组件上方的树中没有匹配的 context provider 时，您希望上下文具有的值。如果没有任何有意义的默认值，请指定为 null。默认值被视为"最后的替代方案"。它是静态的，不会随时间变化。

#### **返回值**

`createContext` 返回一个 context 对象。

context 对象本身不包含任何信息。而是用来表示在组件树中哪些组件可以读取（获取）上下文中的数据，以及哪些组件可以提供（设置）这些数据。通常在上方的组件中使用 `SomeContext.Provider`来指定上下文值，然后在下方的组件中调用 `useContext(SomeContext)` 来读取它。

### **`SomeContext.Provider`**

用上下文 provider 包裹你的组件，来为里面所有的组件指定一个 context 的值：

```JavaScript
function App() {
  const [theme, setTheme] = useState('light');
  // …
  return (
    <ThemeContext.Provider value={theme}>
      <Page />
    </ThemeContext.Provider>
  );
}
```

#### **Props**

-   `value`：该值为你想传递给所有处于这个 provider 内读取该 context 的组件，无论它们处于多深的层级。context 的值可以为任何类型。该 provider 内的组件可通过调用 `useContext(SomeContext)` 来获取它上面最近的 context provider 的 value。

### **`SomeContext.Consumer`**

在 `useContext` 之前，有一种更老的方法来读取上下文：

```JavaScript
function Button() {
  // 🟡 遗留方式 (不推荐)
  return (
    <ThemeContext.Consumer>
      {theme => (
        <button className={theme} />
      )}
    </ThemeContext.Consumer>
  );
}
```

#### **Props**

-   `children`：一个函数。React 将传入与 `useContext()` 相同算法确定的当前上下文的值，来调用该函数，并根据该函数的返回值渲染结果。只要当来自父组件的上下文发生变化，React 就会重新调用该函数。

### **`useContext(SomeContext)`**

#### Props

-   `SomeContext`：先前用 `createContext` 创建的 context。context 本身不包含信息，它只代表你可以提供或从组件中读取的信息类型。

#### **返回值**

`useContext` 为调用组件返回 context 的值。它被确定为传递给树中调用组件上方最近的 `SomeContext.Provider` 的 `value`。如果没有这样的 provider，那么返回值将会是为创建该 context 传递给 `createContext` 的 `defaultValue`。返回的值始终是最新的。如果 context 发生变化，React 会自动重新渲染读取 context 的组件。

### 例子

```JSX
const { createRoot } = ReactDOM;
const { createContext, useContext, useState } = React;

const ThemeContext = createContext(null);
const CurrentUserContext = createContext(null);

function App() {
  const [theme, setTheme] = useState("light");
  const [currentUser, setCurrentUser] = useState(null);
  return (
    <ThemeContext.Provider value={theme}>
      <CurrentUserContext.Provider
        value={{
          currentUser,
          setCurrentUser
        }}
      >
        <WelcomePanel />
        <label>
          <input
            type="checkbox"
            checked={theme === "dark"}
            onChange={(e) => {
              setTheme(e.target.checked ? "dark" : "light");
            }}
          />
          Use dark mode
        </label>
      </CurrentUserContext.Provider>
    </ThemeContext.Provider>
  );
}

function WelcomePanel({ children }) {
  const { currentUser } = useContext(CurrentUserContext);
  return (
    <Panel title="Welcome">
      {currentUser !== null ? <Greeting /> : <LoginForm />}
    </Panel>
  );
}

function Greeting() {
  const { currentUser } = useContext(CurrentUserContext);
  return <p>You logged in as {currentUser.name}.</p>;
}

function LoginForm() {
  const { setCurrentUser } = useContext(CurrentUserContext);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const canLogin = firstName !== "" && lastName !== "";
  return (
    <>
      <label>
        First name{": "}
        <input
          required
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
      </label>
      <label>
        Last name{": "}
        <input
          required
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
      </label>
      <Button
        disabled={!canLogin}
        onClick={() => {
          setCurrentUser({
            name: firstName + " " + lastName
          });
        }}
      >
        Log in
      </Button>
      {!canLogin && <i>Fill in both fields.</i>}
    </>
  );
}

function Panel({ title, children }) {
  const theme = useContext(ThemeContext);
  const className = "panel-" + theme;
  return (
    <section className={className}>
      <h1>{title}</h1>
      {children}
    </section>
  );
}

function Button({ children, disabled, onClick }) {
  const theme = useContext(ThemeContext);
  const className = "button-" + theme;
  return (
    <button className={className} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

const root = createRoot(document.getElementById("root"));

root.render(<App />);
```
