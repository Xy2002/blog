---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "结构体"
slug: rust-structs
featured: false
draft: false
tags:
  - Rust
description: "Rust 的 struct 把相关数据捆成一个类型，impl 块给它加方法。没有继承和构造函数，self 的三种写法决定方法能不能改数据、调用后实例还在不在。"
---

一个用户有用户名、邮箱、登录次数，用 tuple 装就是 `(bool, String, String, u64)`，取邮箱写 `user.2`，过一周回来看，根本分不清哪个位置是哪个。数据只要有名字上的区别，就该给它一个类型，struct 干的就是这件事：把相关的字段捆在一起，每个字段有名字和类型。

## 三种 struct

最常用的是普通结构体，字段带名字：

```rust
struct User {
    active: bool,
    username: String,
    email: String,
    sign_in_count: u64,
}

fn main() {
    let mut user1 = User {
        active: true,
        username: String::from("someusername123"),
        email: String::from("someone@example.com"),
        sign_in_count: 1,
    };

    user1.email = String::from("anotheremail@example.com");
    println!("{}", user1.email);
}
```

构造时每个字段都要给值，顺序可以和定义不同，少给一个编译器直接报错并指出缺哪个。字段能不能改取决于实例是不是 `mut`，Rust 没有字段级别的 `mut`，要么整个实例可变，要么都不可变。这点和有些语言不一样，想只放开一个字段，靠的是把字段设为私有再提供修改方法。

变量名和字段名相同时可以简写，`User { username, email, .. }`，少写一半。基于已有实例造新实例用更新语法，`..user1` 表示剩下的字段从 `user1` 拿：

```rust
let user2 = User {
    email: String::from("bob@example.com"),
    ..user1
};
```

这里有个坑：`username` 是 `String`，更新语法会把它的所有权从 `user1` 移走，之后 `user1` 就不能再用了，哪怕只移走了一个字段。`active` 和 `sign_in_count` 是实现了 `Copy` 的类型，复制过去不影响原实例。判断标准就是字段类型是不是 `Copy`，是 `String`、`Vec` 这类堆上数据的，移动之后原实例作废。

第二种是元组结构体，只有类型没有字段名，靠位置区分：

```rust
struct Color(i32, i32, i32);
struct Point(i32, i32, i32);

fn main() {
    let black = Color(0, 0, 0);
    let origin = Point(0, 0, 0);
    println!("{}", origin.0);
    // let c: Color = origin; // 编译错误：类型不同
}
```

`Color` 和 `Point` 内部都是三个 `i32`，但是类型不同，不能互相赋值。元组结构体的价值就在这里，给一组数据套个有含义的类型名，编译器帮着拦住把坐标传给颜色参数这种错误。字段超过三个或者位置含义不明显时，还是回到普通结构体，`point.1` 到底是 y 还是 z，靠猜迟早出错。

第三种是类单元结构体，没有字段：

```rust
struct AlwaysEqual;

fn main() {
    let subject = AlwaysEqual;
}
```

它不存数据，作用是当标记用，比如给某个类型实现 trait 时需要一个占位类型，或者表达「这个状态存在」本身。日常业务代码里少见，见到了知道它不是写漏了字段就行。

还有个调试时的小事：struct 默认不能用 `{:?}` 打印，要加 `#[derive(Debug)]` 派生。打印结构体排查问题前先加这一行，不然报错信息绕来绕去，最后发现只是没派生 `Debug`。

## 方法：self 的三种写法

数据有了，行为写在 `impl` 块里。方法第一个参数是 `self`，三种写法决定了方法的权限：

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn increase_width(&mut self, increment: u32) {
        self.width += increment;
    }

    fn destroy(self) {
        println!("Rectangle destroyed!");
    }
}

fn main() {
    let mut rect = Rectangle { width: 30, height: 50 };
    println!("Area: {}", rect.area());   // 1500
    rect.increase_width(10);
    println!("New width: {}", rect.width); // 40
    rect.destroy();
    // rect.area(); // 编译错误：所有权已经移走
}
```

`&self` 只读借用，`&mut self` 可变借用，`self` 直接拿走所有权。默认选 `&self`，需要改字段才升级到 `&mut self`，`self` 只用在方法调用后实例就该作废的场景，比如把一种类型转换成另一种类型，转换完旧的没必要留着。这个时候编译器会保证调用后没人再误用旧实例。

方法可以和字段同名，靠有没有括号区分，`rect.width` 是字段，`rect.width()` 是方法。这个特性偶尔用来做 getter，但是同名容易看混，普通代码里尽量避开。

## 关联函数：没有 self 的函数

`impl` 块里不带 `self` 的函数叫关联函数，用 `::` 调用，最常见的用途是当构造器：

```rust
impl Rectangle {
    fn new(width: u32, height: u32) -> Self {
        Self { width, height }
    }

    fn square(size: u32) -> Self {
        Self { width: size, height: size }
    }
}

fn main() {
    let rect = Rectangle::new(30, 50);
    let square = Rectangle::square(20);
    println!("{} x {}", rect.width, rect.height);
    println!("{} x {}", square.width, square.height);
}
```

Rust 没有构造函数关键字，`new` 只是个约定俗成的名字，`String::new()`、`Vec::new()` 都是这个套路。`Self` 是当前类型的别名，写 `-> Self` 比写全类型名省事，改类型名时也少改一处。

再来看看为什么要用 `new` 而不是直接字面量构造。字段全公开、构造没校验时，字面量足够，写个 `new` 是多余的。但是字段一旦私有，或者构造时要做校验和默认值填充，`new` 就是唯一的入口，规则收在一处。比如宽高不允许为 0，在 `new` 里拦住，外部怎么调用都造不出非法实例。判断标准就是构造有没有规则，有规则才需要 `new`。

一个类型可以有多个 `impl` 块，编译器不介意。实际用途是按功能分组，或者给不同 trait 写实现时分开。把所有方法塞进一个 `impl` 也没错，块的数量纯粹是组织问题。

元组结构体还有个常见用法叫 newtype 模式：只包一个字段，给基本类型套个专属名字。`struct Meters(f64)` 和 `struct Seconds(f64)` 内部都是 `f64`，但是把秒数传给要米数的函数会编译报错，单位混淆这种 bug 在编译期就被拦住。代价是取值要写 `.0`，做运算要先拆出来或者自己实现运算符 trait。值不值得，看这个数字传错的后果有多严重，金额、坐标、时间这类容易混的，套一层很划算；普通计数就没必要。

## 和 class 的区别

从面向对象语言过来，最容易找的是继承和构造函数，Rust 两个都没有。复用行为靠 trait 和组合：结构体里嵌另一个结构体，共享行为用 trait 定义接口。没有继承意味着没有父类字段的隐式带入，数据结构长什么样，定义里写得明明白白，代价是某些层级建模要多写转发代码。

还有个边界值得记住：struct 字段默认私有到当前模块，跨模块使用要逐个加 `pub`，加了 `pub` 就等于承诺这个字段是公开接口，以后改类型就是破坏性变更。拿不准的字段先私有，提供方法访问，想放开随时能放开，收回去就难了。更新语法移动所有权那条也一样，`..user1` 写下去之前，先想清楚 `user1` 后面还用不用。
