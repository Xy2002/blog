---
author: Marshall
pubDatetime: 2026-04-12T13:26:07Z
title: "antd Form 为什么要用 Form.Item 包一层"
slug: antd-form-source-analysis
featured: false
draft: false
tags:
  - React
description: "Form.Item 包住 Input 才能收集值，靠的是 rc-field-form 的 Field 注册、cloneElement 注入受控 props，再经 dispatch 更新 FormStore 并通知观察者。"
---

用 antd 写表单，每个控件外面都要包一层 `Form.Item`，`name`、`rules` 也都写在这一层上，里面的 `Input` 反而什么都不用写：

```jsx
<Form name="wrap" labelCol={{ flex: "110px" }} wrapperCol={{ flex: 1 }}>
  <Form.Item label="用户名" name="username" rules={[{ required: true }]}>
    <Input />
  </Form.Item>
  <Form.Item label="密码" name="password" rules={[{ required: true }]}>
    <Input.Password />
  </Form.Item>
  <Form.Item label=" ">
    <Button type="primary" htmlType="submit">Submit</Button>
  </Form.Item>
</Form>
```

提交时 `onFinish` 能直接拿到 `{ username: "...", password: "..." }`。`Input` 没有绑 `value` 和 `onChange`，值是怎么被收集走的？答案就在那层包裹里。

## 逻辑不在 antd，在 rc-field-form

antd 的组件大多是套壳：样式和 API 在 antd，核心逻辑在 rc 系列库里。`Form` 对应 rc-field-form 的 `RefForm`，`Form.Item` 里真正干活的是 `Field`。所以看 antd 源码看不到收集值的逻辑，得去 rc-field-form 里找。

整条链路其实就四步：Field 挂载时向 Form 注册自己；Field 把受控 props 注入子控件；用户输入触发 `onChange`，Field 通过 `dispatch` 把新值写回 Form 的 store；store 通知相关 Field 重新渲染。后面逐个看。

## Field 注册：先让 Form 知道有这个字段

`Field` 是 class 组件，挂载时在 `componentDidMount` 里注册：

```ts
public componentDidMount() {
  const { shouldUpdate, fieldContext } = this.props;
  this.mounted = true;
  if (fieldContext) {
    const { getInternalHooks } = fieldContext;
    const { registerField } = getInternalHooks(HOOK_MARK);
    this.cancelRegisterFunc = registerField(this);
  }
  if (shouldUpdate === true) {
    this.reRender();
  }
}
```

这里有个绕弯子的地方：class 组件在构造函数里拿不到 Context，所以外面包了一个函数组件 `WrapperField`，用 `useContext(FieldContext)` 取出 context，再作为 prop 传给 class `Field`。现在新写组件不会这么干，这是老代码的历史包袱，但是不影响理解主线。

`FieldContext` 是谁提供的？`Form` 内部用 `useForm` 拿到 `formInstance`，再通过 Provider 把它传下去：

```tsx
const [formInstance] = useForm(form);
const formContextValue = useMemo(
  () => ({ ...formInstance, validateTrigger }),
  [formInstance, validateTrigger]
);
return (
  <FieldContext.Provider value={formContextValue}>
    {childrenNode}
  </FieldContext.Provider>
);
```

`useForm` 的逻辑很短：外部传了 `form` 实例就用外部的，没传就新建一个 `FormStore`。`FormStore` 是整个表单的状态中心，`store` 对象存所有字段的值，`fieldEntities` 数组存所有注册进来的 Field 实例，`getForm()` 把 `getFieldValue`、`setFieldsValue`、`validateFields` 这类方法暴露出去。内部方法比如 `registerField`、`dispatch` 藏在 `getInternalHooks(HOOK_MARK)` 后面，key 不对就警告加返回 null，防止外部乱调。

再来看看 `registerField` 做了什么，核心就三件：把 Field 实例 push 进 `fieldEntities`；调 `notifyWatch` 通知监听字段变化的回调；如果 Field 写了 `initialValue` 且 store 里还没有这个字段，就把初始值写进去并通知观察者。

```ts
this.fieldEntities.push(entity);
const namePath = entity.getNamePath();
this.notifyWatch([namePath]);

if (entity.props.initialValue !== undefined) {
  const prevStore = this.store;
  this.resetWithFieldInitialValue({ entities: [entity], skipExist: true });
  this.notifyObservers(prevStore, [entity.getNamePath()], {
    type: "valueUpdate",
    source: "internal",
  });
}
```

可以看出注册的本质是登记名册。Form 之后要校验全部字段、收集全部值、重置表单，靠的都是遍历这份名册。字段卸载时 `cancelRegisterFunc` 把自己从名册里摘掉，`preserve` 为 false 时值也一起清掉。

还有一个细节：Field 不在 Form 里面时，Context 拿到的是默认值，一堆只会打警告的空函数，警告文案就是 `Can not find FormContext. Please make sure you wrap Field under Form.`。在控制台见过这句，基本就是 `Form.Item` 写到 `Form` 外面了。

## 注入受控 props：cloneElement 加 getControlled

注册只是登记，值怎么进出控件靠的是渲染阶段。`Field.render` 对 children 做了 `cloneElement`：

```tsx
public render() {
  const { children } = this.props;
  const { child, isFunction } = this.getOnlyChild(children);
  let returnChildNode;
  if (isFunction) {
    returnChildNode = child;
  } else if (React.isValidElement(child)) {
    returnChildNode = React.cloneElement(
      child,
      this.getControlled(child.props)
    );
  }
  return <React.Fragment key={this.state.resetCount}>{returnChildNode}</React.Fragment>;
}
```

也就是说 `Input` 表面上没写 `value` 和 `onChange`，实际上渲染时被 Field 偷偷塞进去了。`getControlled` 生成的 props 大致长这样：

```ts
const control = {
  ...childProps,
  [valuePropName]: value,        // 默认就是 value: 当前字段值
  [trigger]: eventHandler,       // 默认就是 onChange: 处理函数
};
```

`valuePropName` 和 `trigger` 都可以改，这正是 `Checkbox` 要写 `valuePropName="checked"` 的原因：它的值不在 `value` 上，在 `checked` 上。`Upload` 这类组件则要改 `getValueFromEvent`，因为它抛出来的事件结构和普通 input 不一样。

事件处理函数是整条链路的枢纽：

```ts
const eventHandler = (...args) => {
  let newValue;
  if (getValueFromEvent) {
    newValue = getValueFromEvent(...args);
  } else {
    newValue = defaultGetValueFromEvent(valuePropName, ...args);
  }
  if (normalize) {
    newValue = normalize(newValue, ...args);
  }
  dispatch({ type: "updateValue", namePath, value: newValue });
  if (originTriggerFunc) {
    originTriggerFunc(...args);
  }
};
```

顺序值得注意：先提取值，再过 `normalize` 转换，然后 dispatch 写进 store，最后才调用控件自己原本的 `onChange`。所以在 `Input` 上写的 `onChange` 拿到事件时，store 里已经是新值了，这个时候调 `form.getFieldValue("username")` 读到的就是刚输入的内容。`normalize` 适合做输入格式化，比如把金额字符串转成数字、把空格 trim 掉，转换发生在入库之前，校验和提交拿到的都是转换后的值。

children 写成函数时走另一条路：不做 cloneElement，函数自己拿到 control 参数手动绑。自定义控件内部结构复杂、没法直接接收 `value/onChange` 时用这种写法，代价是绑定全靠手写，漏绑一个值就收集不到。

## dispatch 之后：更新 store，通知谁重渲染

`dispatch({ type: "updateValue" })` 最终调用 `FormStore.updateValue`，做三件事：

```ts
private updateValue = (name, value) => {
  const namePath = getNamePath(name);
  const prevStore = this.store;
  this.updateStore(setValue(this.store, namePath, value));
  this.notifyObservers(prevStore, [namePath], {
    type: "valueUpdate",
    source: "internal",
  });
  this.notifyWatch([namePath]);
};
```

`setValue` 按 namePath 把值写进 store 的对应位置，namePath 是数组，所以 `name={["user", "name"]}` 能对应到嵌套对象 `{ user: { name: "..." } }`，提交时拿到的就是嵌套结构，不用自己拼。

`notifyObservers` 遍历所有 Field 实例，逐个调 `onStoreChange`。每个 Field 在 `onStoreChange` 里判断这次变化跟自己有没有关系：自己的字段变了、或者依赖的字段变了，才 forceUpdate 重渲染；无关的 Field 直接跳过。这就是 antd Form 输入时不整表重渲染的原因，20 个字段的表单敲一个字，只有当前字段和它的依赖项更新。对比手写受控表单把所有值放一个 state 对象里，敲一个字整个表单组件树都重渲染，字段多了差距很明显。但是手写方案胜在简单直接，字段少于 5 个、没有联动校验时，上 rc-field-form 这套反而绕。

`notifyWatch` 是给外部监听用的，对应 `Form.useWatch` 和 `onValuesChange` 这类需求。watchList 为空时直接返回，不做无用功。

依赖联动也走这条通知链。`dependencies={["password"]}` 写在确认密码的 Field 上，password 变了，确认密码的 Field 收到通知后重新校验。没写 dependencies 又想联动校验，就会碰到改了密码、确认密码的错误提示不消失的问题，根源就在这里：通知到了，但是 Field 判断和自己无关，把更新跳过了。

## 几个容易踩的坑

`Form.Item` 里只能放一个子元素。放两个控件，`getOnlyChild` 拿不到唯一 child，cloneElement 无从下手，值收集直接失效。并排两个输入框的场景，要么拆成两个 `Form.Item`，要么用 `Space.Compact` 包一层再套，或者 children 写函数手动绑。

`initialValue` 只在注册时生效一次。数据是异步请求回来的，请求完再改 `initialValue` 没用，字段早就注册完了。这个时候用 `form.setFieldsValue` 赋值，或者给 Form 加 `key` 强制整表重挂载。前者是正道，后者会把用户已输入的内容一起清掉，只适合编辑页首次加载。

受控和非受控混写也会出问题。给 `Input` 手写了 `value`，cloneElement 注入的值会覆盖还是被覆盖取决于合并顺序，实际表现是输入框打不进字或者值不更新。规则很简单：进了 `Form.Item` 的控件，`value` 和 `onChange` 就交给 Field，不要自己再绑，想监听变化用 `onValuesChange` 或 `useWatch`。

最后是适用边界。这套机制解决的是字段登记、值收集、校验和联动，表单越复杂收益越大；只有两三个字段的搜索框，手写 useState 更短也更好懂。理解 Field 注册加 cloneElement 注入这条主线之后，`valuePropName`、`getValueFromEvent`、`dependencies` 这些 API 就都不用背了，知道它们各自卡在链路的哪一环，需要时查文档即可。
