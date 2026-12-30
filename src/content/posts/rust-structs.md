---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "4. 结构体"
slug: rust-structs
featured: false
draft: false
tags:
  - Rust
description: "结构体（Struct）是 Rust 中用于将相关的数据组合在一起的一种自定义数据类型，类似于其他语言中的\"类\"或\"记录\"。Rust 的结构体非常灵活，适用于定义复杂的数据模型。"
---

结构体（Struct）是 Rust 中用于将相关的数据组合在一起的一种自定义数据类型，类似于其他语言中的"类"或"记录"。Rust 的结构体非常灵活，适用于定义复杂的数据模型。

## 定义结构体

### 普通结构体

定义结构体时使用  `struct`  关键字并给它命名，命名应描述所组合数据的意义。在大括号中定义字段的名字和类型，我们称其为  **字段**（*field*）。创建结构体实例时，以结构体名字开头，在大括号中使用  `key: value`  形式提供字段值，字段顺序可以与声明顺序不同。结构体定义是类型的模板，实例则是填入具体数据的类型值，下面是例子：

```rust
struct User {
    active: bool,
    username: String,
    email: String,
    sign_in_count: u64,
}

fn main() {
    let user1 = User {
        active: true,
        username: String::from("someusername123"),
        email: String::from("someone@example.com"),
        sign_in_count: 1,
    };
}
```

为了从结构体中获取某个特定的值，可以使用点号。举个例子，想要用户的邮箱地址，可以用  `user1.email`。如果结构体的实例是可变的，我们可以使用点号并为对应的字段赋值，例如：

```rust
fn main() {
    let mut user1 = User {
        active: true,
        username: String::from("someusername123"),
        email: String::from("someone@example.com"),
        sign_in_count: 1,
    };

    user1.email = String::from("anotheremail@example.com");
}
```

`..`  语法指定了剩余未显式设置值的字段应有与给定实例对应字段相同的值。因此，可以基于已有实例创建新实例，并修改部分字段：

```rust
// 注意：使用字段更新语法时，`user1`必须实现`Copy`特征或所有权被转移，不能再使用`user1`。
let user2 = User {
    email: String::from("bob@example.com"),
    ..user1 // `..user1` 必须放在最后！
};
```

上面的例子中，定义了 Rust 三种类型的其中一种：**普通结构体（Classic Struct）**。

**普通结构体** 包含若干命名字段，每个字段都有自己的类型。

### 元组结构体

接下来讲讲 Rust 中的第二种结构体： **元组结构体（tuple structs）**。在 1. 基础语法#元组 这篇文章中，有介绍到元组的定义。

**元组结构体** 有着结构体名称提供的含义，但没有具体的字段名，只有字段的类型，例如：

```rust
struct Color(i32, i32, i32);
struct Point(i32, i32, i32);

fn main() {
    let black = Color(0, 0, 0);
    let origin = Point(0, 0, 0);

	let x = origin.0; // 使用索引访问元组结构体的数据
	let y = origin.1;
}
```

### 类单元结构体

最后再讲讲 Rust 中的第三种结构体： **类单元结构体（unit-like struct）**。在 1. 基础语法#单元元组中，有讲到 unit 类型元组，类单元结构体类似于`()`。

**类单元结构体** 没有任何字段，通常用于标记或实现某些特征，举个例子：

```rust
struct AlwaysEqual;

fn main() {
    let subject = AlwaysEqual;
}
```

## 方法与关联函数

### 方法

在 Rust 中，可以通过`impl`块为结构体定义方法和关联函数，使结构体具备行为（即函数功能）。

**方法**（method）与函数类似：它们使用  `fn`  关键字和名称声明，可以拥有参数和返回值，同时包含在某处调用该方法时会执行的代码。方法的第一个参数通常是`self`，表示实例本身。`self`可以有三种形式：

- `self`：表示方法获得结构体实例的所有权。
- `&self`：表示方法对结构体实例的不可变借用。（`&self` 是 `self: &Self` 的简写，`Self` 是 `impl` 块中类型的别名。）
- `&mut self`：表示方法对结构体实例的可变借用。

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    // 使用 &self，不改变实例，只读取数据
    fn area(&self) -> u32 {
        self.width * self.height
    }

    // 使用 &mut self，允许修改实例
    fn increase_width(&mut self, increment: u32) {
        self.width += increment;
    }

    // 使用 self，表示转移所有权
    fn destroy(self) {
        println!("Rectangle destroyed!");
    }

	// 方法可以和字段同名
	fn width(&self) -> bool {
        self.width > 0
    }
}

fn main() {
    let mut rect = Rectangle { width: 30, height: 50 };

    println!("Area: {}", rect.area()); // 调用不可变方法

    rect.increase_width(10); // 调用可变方法
    println!("New width: {}", rect.width);

	// Rust 通过是否使用圆括号()来判断访问的是字段还是方法
	if rect1.width() {
		println!("The rectangle has a nonzero width; it is {}", rect1.width);
	}

    rect.destroy(); // 调用转移所有权的方法
    // rect 现在已被销毁，不能再使用
}

```

### 关联函数

所有在  `impl`  块中定义的函数被称为  **关联函数**（*associated functions*），因为它们与  `impl`  后面命名的类型相关。关联函数的一个重要特性是它们不以 self 为第一个参数。这意味着它们并**不是**方法，因为方法必须有一个 self 参数来表示调用该方法的结构体实例。关联函数不作用于一个结构体的实例，而是与该类型相关联的**静态函数**。

简而言之：关联函数是与结构体关联但不依赖于实例的函数。它们的第一个参数不是`self`，通常用作构造函数或一些与实例无关的辅助函数。调用时需要使用`::`语法。

通过一个例子来看看关联函数的特征：

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    // 关联函数：构造一个新的 Rectangle 实例
    fn new(width: u32, height: u32) -> Self {
        Self { width, height }
    }

    // 关联函数：返回一个单位正方形
    fn square(size: u32) -> Self {
        Self { width: size, height: size }
    }
}

fn main() {
    let rect1 = Rectangle::new(30, 50); // 调用构造函数
    let square = Rectangle::square(20); // 调用辅助函数

    println!("Rectangle: {} x {}", rect1.width, rect1.height);
    println!("Square: {} x {}", square.width, square.height);
}
```

最后补充一下，结构体可以拥有多个 impl 块，但是实用的例子要到后面再举（文档说的）

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

impl Rectangle {
    fn perimeter(&self) -> u32 {
        2 * (self.width + self.height)
    }
}
```

## 总结

结构体是 Rust 中一种强大而灵活的工具，用于将相关的数据组合在一起，并为这些数据定义行为（方法）和功能（关联函数）。通过使用不同类型的结构体和 `impl` 块，开发者可以创建复杂的数据模型，并以一种安全且高效的方式操作这些数据。无论是简单的记录、复杂的数据模型，还是仅用于标记目的的单元结构体，Rust 提供了丰富的语法和功能来支持这些需求。
