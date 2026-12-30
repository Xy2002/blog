---
author: Marshall
pubDatetime: 2026-04-12T13:26:07Z
title: "Antd form源码分析"
slug: antd-form-source-analysis
featured: false
draft: false
tags:
  - React
description: "在使用组件库的 Form 时，可以发现，每个属于 Form 的元素都要用 Form.Item 包裹起来，比如下面的代码："
---

在使用组件库的 Form 时，可以发现，每个属于 Form 的元素都要用 Form.Item 包裹起来，比如下面的代码：

```HTML
  <Form
    name="wrap"
    labelCol={{ flex: '110px' }}
    labelAlign="left"
    labelWrap
    wrapperCol={{ flex: 1 }}
    colon={false}
    style={{ maxWidth: 600 }}
  >
    <Form.Item label="Normal label" name="username" rules={[{ required: true }]}>
      <Input />
    </Form.Item>

    <Form.Item label="A super long label text" name="password" rules={[{ required: true }]}>
      <Input />
    </Form.Item>

    <Form.Item label=" ">
      <Button type="primary" htmlType="submit">
        Submit
      </Button>
    </Form.Item>
  </Form>
```

那为什么要这么做呢？接下来就从其源码去分析其原因。

## rc-field-form

实际上，antd 的`Form`组件是基于`rc-field-form`去实现的，`rc-field-form`也是蚂蚁的开源库，antd 的组件基本都是基于 rc 进行封装的，大部分逻辑都是在 rc 里实现的。`Form`组件就是`rc-field-form`里的`RefForm`，`Form.Item`组件是`RefForm`里的`RefForm.Field`。

`Form` 组件收集 `Field` 组件的值的过程涉及几个关键步骤和机制。以下是这个过程的总结：

1. Field 注册:

-   当 `Field` 组件被渲染时，它会通过 `FieldContext` 注册自己到所属的 `Form` 实例中。这一步骤确保 `Form` 能够追踪到所有的 `Field` 组件。

1. 控制属性传递:

-   `Field` 组件使用 `getControlled` 方法来生成并传递控制属性（如 `value` 和 `onChange`）给实际的表单控件（例如 `input`）。这些控制属性直接与 `Form` 实例的状态相连。

1. 用户交互和值更新:

-   当用户与表单控件交互（例如输入文本），控件的 `onChange` 事件被触发。这个事件处理函数负责更新 `Form` 实例中相应 Field 的值。

1. 状态同步:

-   触发器事件使用 `dispatch` 方法更新表单的状态，传递 `updateValue` action。然后，`dispatch`方法根据`updateValue` action 调用`updateValue`方法，更新表单存储中的 Field 值，任何依赖于该字段值的组件都会根据新状态重新渲染。

```mermaid
flowchart TD
    A[Field 组件挂载] -->|注册到 Form| B[Form 组件]
    B --> C[生成受控组件属性getControlled]
    C --> D[用户交互]
    D --> E[触发器事件 如 onChange]
    E --> F[调用 dispatch 更新状态]
    F -->|updateValue 动作| G[更新字段值 updateValue]
    G --> H[通知和渲染更新]
```

然后开始逐步的代码分析：

### 1.Field 注册

`componentDidMount`: 在组件挂载时，Field 将自身注册到表单实例中。这是通过调用`fieldContext`的`getInternalHooks`方法获取的`registerField`函数实现的。

```TypeScript
// Field.tsx

  public componentDidMount() {
    const { shouldUpdate, fieldContext } = this.props;

    this.mounted = true;

    // 在初始化时注册Field
    if (fieldContext) {
      const { getInternalHooks }: InternalFormInstance = fieldContext;
      const { registerField } = getInternalHooks(HOOK_MARK);
      this.cancelRegisterFunc = registerField(this);
    }

    // 如果Field未准备好，则为组件再进行一次渲染
    if (shouldUpdate === true) {
      this.reRender();
    }
  }
```

注：在`props`中，`fieldContext`的存在是因为由于类组件无法在构造函数中获取上下文，因此将上下文作为 `prop` 而不是`context api` 传递。实际上`Field`组件并不是直接使用`class Field`，而是`WrapperField`这个函数组件，这个函数组件对`class Field`进行了包装，在这个函数组件内，使用`Context Api`获取了`Context`并传递给`Field`。

```TypeScript
// Field.tsx

function WrapperField({ name, …restProps })
{
  …
  const fieldContext = React.useContext(FieldContext);
  …
  return (
    <Field
      …
      fieldContext={fieldContext}
    />
  );
}
```

同时，为了深刻理解其原理，也要看一下 FieldContext 的实现，因为我们要了解到 registerField 的函数内部实现原理。

在`Field.tsx`的顶部就从 `FieldContext.ts` 引入了 `FieldContext` ，这个 Context 的默认值为 Context 提供了一系列默认函数（如`getFieldValue`,`setFieldsValue`等），这些函数在没有合适的`Form`环境下被调用时会发出警告。

```TypeScript
// FieldContext.ts

const warningFunc: any = () => {
  warning(false, 'Can not find FormContext. Please make sure you wrap Field under Form.');
};

const Context = React.createContext<InternalFormInstance>({
  getFieldValue: warningFunc,
  getFieldsValue: warningFunc,
  getFieldError: warningFunc,
  getFieldWarning: warningFunc,
  getFieldsError: warningFunc,
  isFieldsTouched: warningFunc,
  isFieldTouched: warningFunc,
  isFieldValidating: warningFunc,
  isFieldsValidating: warningFunc,
  resetFields: warningFunc,
  setFields: warningFunc,
  setFieldValue: warningFunc,
  setFieldsValue: warningFunc,
  validateFields: warningFunc,
  submit: warningFunc,

  getInternalHooks: () => {
    warningFunc();

    return {
      dispatch: warningFunc,
      initEntityValue: warningFunc,
      registerField: warningFunc,
      useSubscribe: warningFunc,
      setInitialValues: warningFunc,
      destroyForm: warningFunc,
      setCallbacks: warningFunc,
      registerWatch: warningFunc,
      getFields: warningFunc,
      setValidateMessages: warningFunc,
      setPreserve: warningFunc,
      getInitialValue: warningFunc,
    };
  },
});
```

同时，我们需要知道`Field`所使用的`FieldContext`是如何获得的：

`Form`使用`useForm`得到`formInstance`，并且，`formInstance`实现了一系列方法来管理表单的状态，然后通过`useMemo`创建了包含`formInstance`和`validateTrigger`的记忆化对象，并传给了`FieldContext.Provider`。

因此，`Field`在被`Form`包裹时，使用的 Context 其实是由`Form`所提供的。

```TypeScript
// Form.tsx

const Form = ({
  …,
  form
}) => {
  …
  const [formInstance] = useForm(form);
  …
  const formContextValue = React.useMemo(
    () => ({
      …formInstance,
      validateTrigger,
    }),
    [formInstance, validateTrigger],
  );

  const wrapperNode = (
    <ListContext.Provider value={null}>
      <FieldContext.Provider value={formContextValue}>{childrenNode}</FieldContext.Provider>
    </ListContext.Provider>
  );
  …
}
```

这里同时也要了解一下`useForm`。这个 Hook 接收一个类型为`FormInstance`的参数`form`，通过`useRef`创建一个引用值，如果有传参就直接赋值给这个引用，如果没有就通过`FormStore`创建一个 instance 赋值给换这个引用值。

```TypeScript
// useForm.ts
function useForm<Values = any>(form?: FormInstance<Values>): [FormInstance<Values>] {
  const formRef = React.useRef<FormInstance>();
  const [, forceUpdate] = React.useState({});

  if (!formRef.current) {
    if (form) {
      formRef.current = form;
    } else {
      // Create a new FormStore if not provided
      const forceReRender = () => {
        forceUpdate({});
      };

      const formStore: FormStore = new FormStore(forceReRender);

      formRef.current = formStore.getForm();
    }
  }

  return [formRef.current];
}
```

FormStore 内部实现了一系列有关表单状态的函数，并通过`getForm`将这些函数公开。

```TypeScript
// useForm.ts
class FormStore {
    …
    public getForm = (): InternalFormInstance => ({
        getFieldValue: this.getFieldValue,
        getFieldsValue: this.getFieldsValue,
        getFieldError: this.getFieldError,
        getFieldWarning: this.getFieldWarning,
        getFieldsError: this.getFieldsError,
        isFieldsTouched: this.isFieldsTouched,
        isFieldTouched: this.isFieldTouched,
        isFieldValidating: this.isFieldValidating,
        isFieldsValidating: this.isFieldsValidating,
        resetFields: this.resetFields,
        setFields: this.setFields,
        setFieldValue: this.setFieldValue,
        setFieldsValue: this.setFieldsValue,
        validateFields: this.validateFields,
        submit: this.submit,
        _init: true,

        getInternalHooks: this.getInternalHooks,
    });

    private getInternalHooks = (key: string): InternalHooks | null => {
        if (key === HOOK_MARK) {
          this.formHooked = true;

          return {
            dispatch: this.dispatch,
            initEntityValue: this.initEntityValue,
            registerField: this.registerField,
            useSubscribe: this.useSubscribe,
            setInitialValues: this.setInitialValues,
            destroyForm: this.destroyForm,
            setCallbacks: this.setCallbacks,
            setValidateMessages: this.setValidateMessages,
            getFields: this.getFields,
            setPreserve: this.setPreserve,
            getInitialValue: this.getInitialValue,
            registerWatch: this.registerWatch,
          };
    }

    warning(false, '`getInternalHooks` is internal usage. Should not call directly.');
    return null;
  };
  …
  private getFieldValue = (name: NamePath) => {…}
  …
}
```

回到`Field`组件，在挂载阶段调用了`registerField`，此时也需要分析一下`registerField`内部实现。

1. **Field 实体添加到数组**:将传入的`entity`（即 Field 组件的实例）添加到`fieldEntities`数组中。`fieldEntities`是用来跟踪表单中所有`Field`的数组。这样，表单可以知道哪些`Field`是其一部分，并据此管理它们的状态。

```TypeScript
// useForm.ts

this.fieldEntities.push(entity);
```

1. **获取 Field 名称路径并通知观察者:**

-   `getNamePath`方法从`Field`实体中获取其名称路径。名称路径是一个标识 Field 的唯一路径（通常是一个字符串数组），用于在表单的整体状态中定位该`Field`。
-   `notifyWatch`方法使用这个名称路径来通知表单中的其他相关部分（如依赖于该`Field`的其他`Field`）。这种机制用于实现诸如`Field`间的联动逻辑。

```TypeScript
// useForm.ts

const namePath = entity.getNamePath();
this.notifyWatch([namePath]);
```

这里一同分析一下`notifyWatch`方法，这个方法的主要任务如下：

2.1. **检查 Watch List**：首先检查 `watchList` 的长度。`watchList` 是一个数组，包含了注册到表单的所有回调函数。这些回调函数通常用于监听表单 Field 值的变化。

2.2. **获取 Field 值**：调用 `getFieldsValue` 方法来获取当前所有 Field 的值。这个方法有两个变种：一个不带参数的，返回当前 Field 值；另一个带 `true` 参数的，返回所有 Field 的值。

2.3 **执行\*\***回调\*\*：遍历 `watchList` 中的每个回调函数，并传入当前 Field 值 (`values`)、所有 Field 值 (`allValues`) 和触发变化的 Field 的名称路径 (`namePath`) 作为参数。这样，每个回调函数都能根据 Field 值的最新状态来执行相应的逻辑。

```TypeScript
// useForm.ts

  private notifyWatch = (namePath: InternalNamePath[] = []) => {
    // No need to cost perf when nothing need to watch
    if (this.watchList.length) {
      const values = this.getFieldsValue();
      const allValues = this.getFieldsValue(true);

      this.watchList.forEach(callback => {
        callback(values, allValues, namePath);
      });
    }
  };
```

这个方法的作用是通知所有监听表单 Field 变化的回调函数。当任何 Field 的值发生变化时（例如，通过 `Field` 组件注册或值更新），`notifyWatch` 会被调用，以确保所有相关的逻辑能够响应这些变化。

1. **处理初始值：** 如果`entity`的`props`中定义了`initialValue`，则：

-   保存当前的表单状态到`prevStore`。
-   调用`resetWithFieldInitialValue`方法，用初始值重置 Field 值，但仅当 Field 尚未存在于表单状态中时。
-   调用`notifyObservers`方法，通知所有观察者关于 Field 值的更改。

```TypeScript
 // useForm.ts

    if (entity.props.initialValue !== undefined) {
      const prevStore = this.store;
      this.resetWithFieldInitialValue({ entities: [entity], skipExist: true });
      this.notifyObservers(prevStore, [entity.getNamePath()], {
        type: 'valueUpdate',
        source: 'internal',
      });
    }
```

### 2.数据的收集与更新

每个 `Field` 组件都有一个 `getControlled` 方法，它返回包装了更新逻辑的控件属性。这些属性包括一个特定的 `onChange` 事件处理器，当输入值发生变化时，它会更新 `Form` 的内部状态。

顺带看一下 Field 的`render`函数，里面涉及到一个知识点 [cloneElement](https://fe-traning.feishu.cn/wiki/DgHVwo8ztiqW4hkFQBDcETm3ncN) ，`render`函数对`children`使用了`cloneElement`，调用了`getControlled` 方法去生成受控组件的属性修改它的 props，以达到数据收集与更新的目的。

```TypeScript
  // Field.tsx

  public render() {
    const { resetCount } = this.state;
    const { children } = this.props;

    const { child, isFunction } = this.getOnlyChild(children);

    // Not need to `cloneElement` since user can handle this in render function self
    let returnChildNode: React.ReactNode;
    if (isFunction) {
      returnChildNode = child;
    } else if (React.isValidElement(child)) {
      returnChildNode = React.cloneElement(
        child as React.ReactElement,
        this.getControlled((child as React.ReactElement).props),
      );
    } else {
      warning(!child, '`children` of Field is not validate ReactElement.');
      returnChildNode = child;
    }

    return <React.Fragment key={resetCount}>{returnChildNode}</React.Fragment>;
  }
```

这里要着重分析`getControlled`方法，它是这个组件库表单处理的关键函数。

`getControlled` 方法的主要作用是为表单 Field 生成一个包含所有必要属性的对象，这些属性使 Field 能够：

-   正确地响应用户输入（通过事件处理器，如`onChange`）。
-   与表单的内部状态同步（确保 Field 的值反映表单状态）。
-   触发验证逻辑（当 Field 值改变时）。

这个方法首先从组件的 `props` 中提取了一系列属性，这些属性控制着 Field 的行为。例如：

-   `trigger` 通常是 `onChange`，用于指定 Field 值改变时的触发事件。
-   `getValueFromEvent` 是一个函数，用于从事件对象中提取 Field 的值。
-   `normalize` 用于在值设置前对其进行格式化或转换。
-   `valuePropName` 是值属性的名称，通常是 `value`。

```TypeScript
// Field.tsx

const {
      trigger,
      validateTrigger,
      getValueFromEvent,
      normalize,
      valuePropName,
      getValueProps,
      fieldContext,
    } = this.props;
```

然后创建控制属性对象，该对象包含一系列属性和事件处理器，用来让 Field 成为受控组件。

这个对象的关键是一个基于 `trigger` 属性（通常为 `onChange`）定义的事件处理器。当用户与 Field 交互（如输入文本）时，这个处理器被触发。

```TypeScript
// Field.tsx

public getControlled = (childProps: ChildProps = {}) => {
    const control = {
      …childProps,
      …mergedGetValueProps(value),
    };
    control[trigger] = (…args: EventArgs) => {…}
}
```

相当于

```TypeScript
// Field.tsx

const control = {
    …childProps,
   [valuePropName]: val // 一般情况下等同于 value: val,val就是这个Field的值，这确保了Field的显示值始终与内部状态同步。
   [trigger]: (…args: EventArgs) => {…} // 一般情况下等同于 onChange: eventHandler
}
```

`control`为`trigger`（一般情况下为 onChange）指定了一个事件处理器，这个处理器负责在事件发生时更新 Field 的值。

这个事件处理器是 `getControlled` 方法的核心部分，处理用户与 Field 交互时（实际上是被 Field 包裹的组件）的行为。其逻辑如下：

1. 提取新值: 使用 `getValueFromEvent` 从触发的事件中提取新的 Field 值。如果没有提供 `getValueFromEvent`，则直接从事件参数中获取值。
2. 值的规范化: 如果定义了 `normalize` 函数，则对提取的值进行额外的处理或转换。
3. 更新表单状态: 使用内部方法 `dispatch`将新值更新到表单的状态中。这确保了表单的整体状态与 Field 的状态保持一致。

```TypeScript
// Field.tsx

const originTriggerFunc: any = childProps[trigger];

const eventHandler = (…args: EventArgs) => {
  if (getValueFromEvent) {
   newValue = getValueFromEvent(…args);
  } else {
   newValue = defaultGetValueFromEvent(valuePropName, …args); // 一般情况下等同于args[0]
  }

  if (normalize) {
    newValue = normalize(newValue, …args);
  }

  dispatch({
        type: 'updateValue',
        namePath,
        value: newValue,
      });// 等同于 FormStore里的this.updateValue(namePath, newValue);

  if (originTriggerFunc) {
     originTriggerFunc(…args);
  }
};
```

### 3.`Form` 组件的状态更新

刚刚提到，当 `Field` 组件的值发生变化时，它通过 `dispatch` 函数触发 `Form` 实例的状态更新。`Form` 组件内部使用 `useForm` 钩子创建一个表单存储（`FormStore`），该存储管理着所有 Field 的值和状态。

当`dispatch`调用后，在内部调用了`FormStore`里的`updateValue`，`updateValue`方法的主要目的是更新表单存储中的特定 Field 值，并通知相关的观察者和依赖项关于这个更新。

`updateValue`被调用后发生了三个步骤：

1.更新存储

首先使用 `getNamePath` 函数将 `name` （Field 的名称路径）转换为标准的名称路径格式，然后定义`prevStore` 变量保存当前的表单状态，最后调用 `setValue` 函数更新表单存储中对应名称路径的 Field 的值，同时调用`updateStore`方法将`this.store`进行更新。

```TypeScript
// useForm.ts

private updateValue = (name: NamePath, value: StoreValue) => {
    const namePath = getNamePath(name);
    const prevStore = this.store;
    this.updateStore(setValue(this.store, namePath, value));
    //…
}
```

2.通知观察者:

使用 `notifyObservers` 方法通知所有观察者有关 Field 值更新的信息，用于触发 UI 的重渲染或其他逻辑。

```TypeScript
// useForm.ts

this.notifyObservers(prevStore, [namePath], {
      type: 'valueUpdate',
      source: 'internal',
});

 private notifyObservers = (
    prevStore: Store,
    namePathList: InternalNamePath[] | null,
    info: NotifyInfo,
  ) => {
    if (this.subscribable) {
      const mergedInfo: ValuedNotifyInfo = {
        …info,
        store: this.getFieldsValue(true),
      };
      this.getFieldEntities().forEach(({ onStoreChange }) => {
        onStoreChange(prevStore, namePathList, mergedInfo);
      });
    } else {
      this.forceRootUpdate();
    }
  };
```

3.通知依赖项更新:

使用 `notifyWatch` 方法通知所有与该 Field 相关的依赖项，使得任何依赖于该 Field 值的逻辑都能被正确处理。

```TypeScript
// useForm.ts

this.notifyWatch([namePath]);
```

至此，rc-field-form 中，Form 和 Field 组件是如何进行数据收集和更新的大致原理如上，整个代码对于我来说还是有点复杂，可能会有纰漏或错误的地方 😂
