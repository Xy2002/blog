---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "6. 模块系统"
slug: rust-module-system
featured: false
draft: false
tags:
  - Rust
description: "Rust 有许多功能可以让你管理代码的组织，包括哪些内容可以被公开，哪些内容作为私有部分，以及程序每个作用域中的名字。这些功能，有时被统称为 \"模块系统（the module system）\"，包括："
---

Rust 有许多功能可以让你管理代码的组织，包括哪些内容可以被公开，哪些内容作为私有部分，以及程序每个作用域中的名字。这些功能，有时被统称为 "模块系统（the module system）"，包括：

- **包**（*Packages*）：Cargo 的一个功能，它允许你构建、测试和分享 crate。
- **Crates** ：一个模块的树形结构，它形成了库或二进制项目。
- **模块**（*Modules*）和  **use**：允许你控制作用域和路径的私有性。
- **路径**（*path*）：一个命名例如结构体、函数或模块等项的方式。

## crate

**Crate**是 Rust 的编译单元。

- **定义**：Crate 是 Rust 中代码的最小编译单位。每个 Crate 可以是一个库（Library）或者一个二进制可执行文件（Binary）。
- **库 Crate**：提供功能供其他代码复用。默认情况下，库 Crate 的入口是`src/lib.rs`。
- **可执行 Crate**：是一个可以直接运行的二进制文件。默认情况下，可执行 Crate 的入口是`src/main.rs`。
    当你运行`cargo build`或`cargo run`时，Cargo 会根据`main.rs`或`lib.rs`来生成相应的二进制或库文件。

**Crate 类型**：

- **二进制 Crate**：有一个入口函数`fn main()`，用于生成可执行文件。
- **库 Crate**：没有`main()`函数，而是提供一组功能供其他 Crate 使用。

## package

**包**是 Rust 项目的基本单位，一个包包含一个或多个 Crate。一个包会包含一个  *Cargo.toml*  文件，阐述如何去构建这些 crate。Cargo 就是一个包含构建你代码的二进制项的包。Cargo 也包含这些二进制项所依赖的库。其他项目也能用 Cargo 库来实现与 Cargo 命令行程序一样的逻辑。

- **定义**：包是一个项目，可以包含一个库 Crate（`lib.rs`）和一个可执行 Crate（`main.rs`）。
- **Cargo**：Rust 使用`Cargo`来管理包。一个包必须包含一个`Cargo.toml`文件，它定义了包的元信息（如包名、版本、依赖等）。
- **规则**：
    - 一个包最多可以包含一个库 Crate。
    - 一个包可以包含多个可执行 Crate。
    - `Cargo.toml`中定义的`[dependencies]`是包的依赖项。

## module

**模块**用于组织 Crate 内的代码，支持层次化管理。

- **定义**：模块将 Crate 中的代码分成逻辑单元，并通过`mod`关键字定义。
- **作用**：模块帮助防止命名冲突并提高代码的可读性和复用性。
- **声明模块**：使用`mod`关键字可以在 Crate 中声明模块。
- 规则：
    - **从 crate 根节点开始**: 当编译一个 crate, 编译器首先在 crate 根文件（通常，对于一个库 crate 而言是*src/lib.rs*，对于一个二进制 crate 而言是*src/main.rs*）中寻找需要被编译的代码。
    - **声明模块**: 在 crate 根文件中，你可以声明一个新模块；比如，你用`mod garden;`声明了一个叫做`garden`的模块。编译器会在下列路径中寻找模块代码：
        - 内联，在大括号中，当`mod garden`后方不是一个分号而是一个大括号
        - 在文件  *src/garden.rs*
        - 在文件  *src/garden/mod.rs*
    - **声明子模块**: 在除了 crate 根节点以外的其他文件中，你可以定义子模块。比如，你可能在*src/garden.rs*中定义了`mod vegetables;`。编译器会在以父模块命名的目录中寻找子模块代码：
        - 内联，在大括号中，当`mod vegetables`后方不是一个分号而是一个大括号
        - 在文件  *src/garden/vegetables.rs*
        - 在文件  *src/garden/vegetables/mod.rs*
    - **模块中的代码路径**: 一旦一个模块是你 crate 的一部分，你可以在隐私规则允许的前提下，从同一个 crate 内的任意地方，通过代码路径引用该模块的代码。举例而言，一个 garden vegetables 模块下的`Asparagus`类型可以在`crate::garden::vegetables::Asparagus`被找到。
    - **私有 vs 公用**: 一个模块里的代码默认对其父模块私有。为了使一个模块公用，应当在声明时使用`pub mod`替代`mod`。为了使一个公用模块内部的成员公用，应当在声明前使用`pub`。
    - **`use`  关键字**: 在一个作用域内，`use`关键字创建了一个成员的快捷方式，用来减少长路径的重复。在任何可以引用`crate::garden::vegetables::Asparagus`的作用域，你可以通过  `use crate::garden::vegetables::Asparagus;`创建一个快捷方式，然后你就可以在作用域中只写`Asparagus`来使用该类型。

### 示例

#### 声明模块

模块可以直接在`main.rs`或`lib.rs`中定义：

```rust
mod my_module {
    pub fn greet() {
        println!("Hello from my_module!");
    }
}

fn main() {
    my_module::greet();
}
```

#### 分文件管理

当模块的代码较多时，可以将其放在单独的文件中。假设我们有以下目录结构：

```
src/
├── main.rs
└── my_module.rs
```

在`main.rs`中声明并使用模块：

```rust
mod my_module;

fn main() {
    my_module::greet();
}
```

`my_module.rs`文件内容：

```rust
pub fn greet() {
    println!("Hello from my_module!");
}
```

#### 嵌套模块

模块可以嵌套定义，以创建更复杂的层次结构：

```rust
mod outer {
    pub mod inner {
        pub fn greet() {
            println!("Hello from inner module!");
        }
    }
}

fn main() {
    outer::inner::greet();
}
```

#### 使用`pub`关键字公开模块和函数

默认情况下，模块和模块内的项（函数、方法、结构体、枚举、模块和常量）对父模块都是私有的。这意味着父模块中的项不能直接使用子模块中的私有项，但子模块中的项可以使用它们父模块中的项。如果要在模块外使用它们，需要显式使用`pub`关键字公开它们。

## path

### 模块声明与文件系统

路径有两种形式：

- **绝对路径**（*absolute path*）是以 crate 根（root）开头的全路径；对于外部 crate 的代码，是以 crate 名开头的绝对路径，对于当前 crate 的代码，则以字面值  `crate`  开头。例如：`crate::outer::inner::greet()`。
- **相对路径**（*relative path*）从当前模块开始，以  `self`、`super`  或定义在当前模块中的标识符开头。例如，在`outer`模块中，可以用`self::inner::greet()`访问`inner`模块。相对路径中的规则：
    - `self::`表示当前模块，通常用于访问当前模块的子模块。
    - `super::`表示父模块，常用于从当前模块访问父模块中的项。
    - `::`用于分隔模块和项。

下面是代码示例：

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

pub fn eat_at_restaurant() {
    // 绝对路径
    crate::front_of_house::hosting::add_to_waitlist();

    // 相对路径
    front_of_house::hosting::add_to_waitlist();
}
```

### 相对路径中的 super

在多层嵌套模块中，`super`非常有用，`super`关键字表示当前模块的父模块。

假设有如下结构：

```
src/
├── main.rs
└── parent/
    └── mod.rs
    └── child.rs
```

在`child.rs`中，我们可以使用`super::`来访问父模块`parent`中的内容：

```rust
// parent/child.rs
pub fn call_parent() {
    super::greet(); // 使用super访问父模块中的greet函数
}

// parent/mod.rs
pub fn greet() {
    println!("Hello from parent!");
}

mod child;
```

另一个例子：

```rust
fn deliver_order() {}

mod back_of_house {
    fn fix_incorrect_order() {
        cook_order();
        super::deliver_order();
    }

    fn cook_order() {}
}
```

### `use`关键字与路径

使用 `use` 关键字可以简化路径访问：

```rust
mod outer {
    pub mod inner {
        pub fn greet() {
            println!("Hello from inner module!");
        }
    }
}

use outer::inner;

fn main() {
    inner::greet();
}
```
