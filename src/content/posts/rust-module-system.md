---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "模块系统"
slug: rust-module-system
featured: false
draft: false
tags:
  - Rust
description: "Rust 代码拆文件时最容易混的是 package、crate、module 三层。文件放进 src 不会自动被编译，必须有 mod 声明；模块里的东西默认私有，pub 要逐级加。"
---

一个 Rust 文件写到几百行，函数和结构体全挤在一起，名字开始互相打架，改一处要满文件找定义。这个时候自然想拆文件。但是 Rust 拆文件的方式和 JavaScript 不一样：没有每个文件写 `export`、用的时候 `import` 这套流程，文件放进 `src` 目录也不会自动被编译。少写一行 `mod` 声明，文件就跟不存在一样，报错还指向使用处，看起来像是函数没定义。

Rust 的代码组织分三层，package、crate、module，先把这三层分清，后面的规则就顺了。

## package、crate、module 三层

package 是 Cargo 管理的单位，就是一个项目，标志是根目录有个 `Cargo.toml`。crate 是编译单位，分两种：binary crate 有 `main` 函数，编译成可执行文件，入口默认是 `src/main.rs`；library crate 没有 `main`，提供功能给别人用，入口是 `src/lib.rs`。一个 package 最多一个 library crate，可以有多个 binary crate，多出来的放在 `src/bin/` 目录下，每个文件就是一个独立的 binary。

module 是 crate 内部的组织方式，用 `mod` 关键字声明，模块可以嵌套，形成一棵树。crate 的根文件就是这棵树的根。

三层的关系可以这样记：Cargo 按 package 构建，编译器按 crate 编译，代码按 module 分组。日常写代码打交道最多的是 module，package 和 crate 只在建项目、加依赖时碰到。依赖写在 `Cargo.toml` 的 `[dependencies]` 里，引入的每个第三方库就是一个外部 crate。

一个常见的项目结构长这样：

```
my-project/
├── Cargo.toml
└── src/
    ├── main.rs      # binary crate 入口
    ├── lib.rs       # library crate 入口
    └── garden.rs    # 一个模块
```

同时有 `main.rs` 和 `lib.rs` 时，惯例是把逻辑写在 library 里，`main.rs` 只做参数解析和调用。这样测试能直接测 library，逻辑也能被别的 crate 复用。只写个小工具的话，一个 `main.rs` 就够，不用硬拆。

## mod 声明决定文件参不参与编译

模块有两种写法。代码少的时候内联写在大括号里：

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

代码多了拆到单独文件，声明处只写一行 `mod my_module;`，编译器按名字去找文件：先找 `src/my_module.rs`，找不到再找 `src/my_module/mod.rs`。子模块同理，`src/garden.rs` 里声明 `mod vegetables;`，文件放在 `src/garden/vegetables.rs`。

这里有个大坑：Rust 不会扫描目录自动发现文件。`src/` 下放了 `utils.rs`，但是没有任何地方写 `mod utils;`，这个文件就不会被编译，里面的函数用的时候报找不到。反过来，写了 `mod utils;` 却没有对应文件，也会报错。JavaScript 里文件存在就能 import，Rust 里是声明在先，文件跟着声明走。

还有一种文件布局的取舍：`garden.rs` 加 `garden/` 目录放子模块，这是 2018 edition 之后推荐的写法；老的 `garden/mod.rs` 也能用，但是目录里一堆 `mod.rs`，编辑器标签页上分不清谁是谁。新项目用前者，老项目见到后者知道是一回事就行。

## 默认私有，pub 逐级放行

模块里的东西默认私有，父模块看不到子模块的私有项，子模块反而能用父模块的项，因为子模块知道自己定义在哪。想让外面用，要加 `pub`，而且是逐级加的：

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

pub fn eat_at_restaurant() {
    crate::front_of_house::hosting::add_to_waitlist();
}
```

`hosting` 是 `pub mod`，`add_to_waitlist` 是 `pub fn`，两级都放行才能从外面调用。只给函数加 `pub`、模块不加，外面连模块都进不去；只给模块加、函数不加，进去了也调不了。这个设计其实是在逼着想清楚哪些是对外接口，默认全关，要开的逐个开，比默认全开、想藏的再藏要安全。

结构体有个额外规则：`pub struct` 只公开结构体本身，字段还是私有的，字段要单独加 `pub`。枚举正好相反，`pub enum` 的所有变体自动公开。可以看出区别在哪：结构体字段是内部实现，藏起来以后改字段不影响外部；枚举变体是接口的一部分，藏了就没法匹配。

```rust
mod back_of_house {
    pub struct Breakfast {
        pub toast: String,
        seasonal_fruit: String, // 私有字段
    }

    impl Breakfast {
        pub fn summer(toast: &str) -> Breakfast {
            Breakfast {
                toast: String::from(toast),
                seasonal_fruit: String::from("peaches"),
            }
        }
    }
}
```

字段私有带来的连锁反应是，外面没法直接用字面量构造这个结构体，必须提供一个关联函数当构造入口，比如上面的 `summer`。这正是封装想要的效果，构造逻辑收在一处，字段怎么变外部不用跟着改。

## 路径和 use

引用一个项要写路径。绝对路径从 crate 根开始，以 `crate::` 开头；外部 crate 的东西以 crate 名开头。相对路径从当前模块开始，用 `self::` 指当前模块，`super::` 指父模块，或者直接写子模块名：

```rust
fn deliver_order() {}

mod back_of_house {
    fn fix_incorrect_order() {
        cook_order();
        super::deliver_order(); // 父模块的函数
    }

    fn cook_order() {}
}
```

路径写长了很啰嗦，`crate::front_of_house::hosting::add_to_waitlist()` 每次调用都写全。这个时候用 `use` 把路径引入当前作用域，之后只写最后一截：

```rust
use crate::front_of_house::hosting;

pub fn eat_at_restaurant() {
    hosting::add_to_waitlist();
}
```

`use` 到哪一层有个惯例：函数引入到父模块这一层，调用时带模块名 `hosting::add_to_waitlist()`，一眼能看出函数不是本地定义的；结构体、枚举这类类型直接引入到本身。两个模块里有同名项时，用 `as` 改名解决冲突：`use std::fmt::Result; use std::io::Result as IoResult;`。

再来看看 `pub use`，它把引入的项再公开出去，相当于转发。library 的 `lib.rs` 常用这招，把深层模块里的类型提到顶层，外部用 `mylib::Type` 就能拿到，不用写 `mylib::deep::nested::Type`。内部结构怎么拆是自己的事，对外路径保持短和稳定。坑在于 `pub use` 转发出去的项成了公开 API 的一部分，之后挪动内部模块没问题，删掉转发就会破坏外部调用。

批量引入有 glob 写法 `use std::collections::*;`，测试代码里常用，正式代码里少用，因为引入了什么名字不写在明面上，和本地定义撞名时排查费劲。

最后留几个边界。`mod` 声明在一个 crate 里只能出现一次，同一个文件被声明两次会编译错误，所以模块树是严格的树形结构，想共享代码靠 `use` 引用，不是靠重复声明。还有，模块划分解决的是命名和可见性，不解决循环依赖，两个模块互相引用在 Rust 里是允许的，只要路径写对，不像有些语言那样卡死。真正容易栽的还是开头那两个：文件建了忘了写 `mod`，以及 `pub` 只加了一级。这两个报错时先查声明处，别在调用处打转。
