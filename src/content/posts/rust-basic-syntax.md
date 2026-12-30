---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "1. 基础语法"
slug: rust-basic-syntax
featured: false
draft: false
tags:
  - Rust
description: "我认为学习一门编程语言，要先看得懂代码，因此，学习的第一步就是先了解语法，才能快速的学会一门编程语言。"
---

我认为学习一门编程语言，要先看得懂代码，因此，学习的第一步就是先了解语法，才能快速的学会一门编程语言。

## 变量及定义

在 Rust 中，变量默认是不可变的。如果需要定义可变变量，需要使用 `mut` 关键字。

### 不可变变量

```rust
let x = 5;  // 不可变变量
println!("x = {}", x);
// x = 6; // 错误：不可变变量不能重新赋值
```

### 可变变量

```rust
let mut y = 10;  // 可变变量
println!("y = {}", y);
y = 20;  // 重新赋值
println!("y = {}", y);
```

### 定义常量

常量使用 `const` 关键字定义，必须显式声明类型，且在编译时需要确定其值。

```rust
const MAX_POINTS: u32 = 100_000;
println!("MAX_POINTS = {}", MAX_POINTS);
```

- 常量的命名通常使用全大写字母，并用下划线分隔单词。
- 常量的作用域可以是全局的。
- 在编译时会被优化，常量通常直接替换为值。

### 数据类型

Rust 是静态类型语言，在编译时必须知道所有变量的类型。

在 Rust 中，可以分为两个主要的子集：标量（scalar）和复合（compound）

#### 标量类型

**标量**（*scalar*）类型代表一个单独的值。Rust 有四种基本的标量类型：整型、浮点型、布尔类型和字符类型。

##### 整型（integer）

**整数**  是一个没有小数部分的数字。

Rust 提供了多种整数类型，按存储大小和有无符号区分：

| 长度    | 有符号  | 无符号  |
| ------- | ------- | ------- |
| 8-bit   | `i8`    | `u8`    |
| 16-bit  | `i16`   | `u16`   |
| 32-bit  | `i32`   | `u32`   |
| 64-bit  | `i64`   | `u64`   |
| 128-bit | `i128`  | `u128`  |
| arch    | `isize` | `usize` |

> **arch** 根据平台决定（32 位或 64 位）
> **有符号**  和  **无符号**  代表数字能否为负值

##### 浮点数（float）

Rust 的浮点数类型是  `f32`  和  `f64`，分别占 32 位和 64 位。默认类型是  `f64`，因为在现代 CPU 中，它与  `f32`  速度几乎一样，不过精度更高。所有的浮点型都是有符号的。浮点数采用 IEEE-754 标准。

```rust
let x = 2.0;  // f64
let y: f32 = 3.0;  // f32
```

##### 布尔型（bool）

布尔类型使用 `bool` 表示，值为 `true` 或 `false`。

```rust
fn main() {
    let t = true;

    let f: bool = false; // with explicit type annotation
}
```

##### 字符型（char）

Rust 的 `char` 类型表示一个 Unicode 字符，大小为 4 字节。

```rust
fn main() {
    let c = 'z';
    let z: char = 'ℤ'; // with explicit type annotation
    let heart_eyed_cat = '😻';
}
```

#### 复合类型

**复合类型**（*Compound types*）可以将多个值组合成一个类型。Rust 有两个原生的复合类型：元组（tuple）和数组（array）。

##### 元组

元组是将多个类型的值组合到一起的一种方式，长度固定。

```rust
fn main() {
    let tup: (i32, f64, u8) = (500, 6.4, 1);
}
```

`tup`  变量绑定到整个元组上，因为元组是一个单独的复合元素。为了从元组中获取单个值，可以使用模式匹配（pattern matching）来解构（destructure）元组值，像这样：

```rust
fn main() {
    let tup = (500, 6.4, 1);

    let (x, y, z) = tup;

    println!("The value of y is: {y}");
}
```

可以用索引访问元组里的元素：

```rust
let five_hundred = tup.0;
let six_point_four = tup.1;
let one = tup.2;
```

###### 单元元组

不带任何值的元组有个特殊的名称，叫做  **单元（unit）**  元组。这种值以及对应的类型都写作  `()`，表示空值或空的返回类型。如果一个表达式或函数没有显式地返回一个具体的值，那么它会隐式地返回单元值 `()`。

##### 数组

数组的每个元素必须具有相同的类型，且长度固定。

```rust
let a = [1, 2, 3, 4, 5];
println!("The first element is: {}", a[0]);
```

数组的长度是编译时已知的，因此它们分配在栈上而不是堆上。

可以像这样编写数组的类型：在方括号中包含每个元素的类型，后跟分号，再后跟数组元素的数量。

```rust
let a: [i32; 5] = [1, 2, 3, 4, 5];
```

这里，`i32`  是每个元素的类型。分号之后，数字  `5`  表明该数组包含五个元素。

还可以通过在方括号中指定初始值加分号再加元素个数的方式来创建一个每个元素都为相同值的数组：

```rust
let a = [3; 5];
```

变量名为  `a`  的数组将包含  `5`  个元素，这些元素的值最初都将被设置为  `3`。这种写法与  `let a = [3, 3, 3, 3, 3];`  效果相同，但更简洁。

## 函数及定义

Rust 使用 `fn` 关键字定义函数，在函数签名中，**必须**  声明每个参数的类型，返回值使用 `->` 指定类型。

> **Rust 的命名风格**
> Rust 代码中的函数和变量名使用  *snake case*  规范风格。在 snake case 中，所有字母都是小写并使用下划线分隔单词。

### 语句和表达式

- **语句（Statements）**：是执行一些操作但不返回值的指令。例如，使用  let  关键字创建变量并绑定一个值是一个语句。在 Rust 中，语句不返回值，因此不能将一个语句的结果赋值给另一个变量。例如，尝试将` let y = 6;`  语句赋值给另一个变量  x  会导致编译错误，因为  `let y = 6;`  语句本身不返回任何值（在 C 和 Ruby 是会返回的）。
- **表达式（Expressions）**：计算并产生一个值。表达式是 Rust 代码中的主要组成部分，大部分操作都是通过表达式来完成的。例如，数学运算  5 + 6  是一个表达式，计算结果为  11。表达式可以是语句的一部分，例如在  `let y = 6;`  中，6  是一个表达式，其计算结果为  6。并且，函数调用是一个表达式。宏调用是一个表达式。用大括号创建的一个新的块作用域也是一个表达式。

> **结尾表达式**
> "结尾表达式"指的是**函数、代码块或作用域中的最后一个表达式**，它的返回值会自动成为该作用域的返回值。Rust 是一种**基于表达式**的语言，因此任何代码块都可以返回一个值，而无需显式使用 `return` 关键字。
>
> 并且，**结尾表达式不以分号结尾**：若以分号结尾，它会变成语句，返回值为 `()`。

结合上述理论，可以举出一个例子：

```rust
fn main() {
    let y = {
        let x = 3;
        x + 1
    };

    println!("The value of y is: {y}");
}
```

### 无返回值的函数

```rust
fn greet(name: &str) {
    println!("Hello, {}!", name);
}

fn main() {
    greet("Rust");
}
```

### 有返回值的函数

```rust
fn add(a: i32, b: i32) -> i32 {
    a + b  // 注意：没有分号，表示返回这个值
}

fn main() {
    let sum = add(5, 10);
    println!("sum = {}", sum);
}
```

- 如果函数体的最后一个表达式没有分号，则该表达式的值会作为返回值。
- 如果需要显式返回，可以使用 `return` 关键字。

```rust
fn subtract(a: i32, b: i32) -> i32 {
    return a - b;
}
```

## 控制流

### if 表达式

`if`  表达式允许根据条件执行不同的代码分支，代码中的条件  **必须**  是  `bool`  值（和 JavaScript 不一样，Rust 不会自动转换）。如果条件不是  `bool`  值，我们将得到一个错误。

```rust
fn main() {
    let number = 6;

    if number % 4 == 0 {
        println!("number is divisible by 4");
    } else if number % 3 == 0 {
        println!("number is divisible by 3");
    } else if number % 2 == 0 {
        println!("number is divisible by 2");
    } else {
        println!("number is not divisible by 4, 3, or 2");
    }
}
```

上面在标题写到，`if`是一个表达式。因此，我们甚至可以在`let`语句使用`if`表达式。

```rust
fn main() {
    let condition = true;
    let number = if condition { 5 } else { 6 }; // warnning: 一定要保证每个条件返回的数据类型是一致的！

    println!("The value of number is: {number}");
}
```

### loop 循环

`loop` 是一种无限循环，它会一直执行，直到**显式**地使用 `break` 语句退出循环。

```rust
fn main() {
    let mut count = 0;

    loop {
        count += 1;
        println!("count = {}", count);

        if count == 5 {
            break;  // 退出循环
        }
    }
}
```

`loop` 是一个表达式，可以通过 `break` 跳出并返回一个值。如果没有 `break`，它将永远运行下去。并且，也可以使用 `continue` 跳过当前迭代并进入下一次循环。

```rust
fn main() {
    let mut count = 0;

    loop {
        count += 1;
        if count == 3 {
            continue;  // 跳过剩下的代码，继续下一次循环
        }
        println!("count = {}", count);

        if count == 5 {
            break;  // 退出循环
        }
    }
}
```

`loop` 语句可以使用 **标签（label）** 来标记循环，标签是通过 `loop` 语句前加上 `'label_name:` 来定义的，从而在多个嵌套的循环中控制哪个循环被 `break` 或 `continue`。这对于需要跳出特定嵌套循环的场景非常有用。

```rust
fn main() {
    'outer: loop {  // 外层循环带有标签 'outer
        println!("Entering outer loop");

        'inner: loop {  // 内层循环带有标签 'inner
            println!("Entering inner loop");

            // 假设当满足某些条件时，我们希望跳出外层循环
            break 'outer;  // 这将跳出标记为 'outer 的外层循环

            println!("This will not be printed");
        }

        println!("This will also not be printed");
    }

    println!("Exited outer loop");
}
```

### while 循环

当条件为  `true`  就执行，否则退出循环。

```rust
fn main() {
    let mut number = 3;

    while number != 0 {
        println!("{}", number);
        number -= 1;
    }

    println!("LIFTOFF!!!");
}
```

### for 循环

`for` 循环更常用于遍历集合或范围。

```rust
fn main() {
    let array = [10, 20, 30, 40, 50];

    for element in array {
        println!("The value is: {}", element);
    }

	for number in 1. {  // 1. 表示 1 到 3（不包括 4）
        println!("{}", number);
    }
}

```

## 总结

这篇文章介绍了 Rust 编程语言的基础语法，包括变量的定义和使用、数据类型、函数定义、控制流等关键概念。以下是文章内容的总结：

### 变量及定义

- **不可变变量**：用 `let` 声明，不能改变其值。
- **可变变量**：用 `let mut` 声明，可以改变其值。
- **常量**：用 `const` 声明，必须显式声明类型，并且在编译时确定其值。

### 数据类型

Rust 是静态类型语言，主要分为标量（scalar）和复合（compound）类型。

#### 标量类型

- **整型**：有符号（i8, i16, i32, i64, i128, isize）和无符号（u8, u16, u32, u64, u128, usize）。
- **浮点型**：f32 和 f64，默认是 f64。
- **布尔型**：`bool`，值为 `true` 或 `false`。
- **字符型**：`char`，表示一个 Unicode 字符。

#### 复合类型

- **元组（tuple）**：固定长度，可以包含不同类型的元素。
- **数组（array）**：固定长度，所有元素必须是相同类型。

### 函数及定义

- 使用 `fn` 关键字定义函数。
- 函数参数和返回值需要显式声明类型。
- 函数体最后一个表达式的值会作为返回值。

### 控制流

- **if 表达式**：条件必须是布尔值，用于执行不同的代码分支。
- **loop 循环**：无限循环，需要显式使用 `break` 退出。支持标签以控制嵌套循环的退出。
- **while 循环**：在条件为真时执行循环体。
- **for 循环**：用于遍历集合或范围。

通过这些基础知识，你可以了解并阅读 Rust 的基本代码结构，为进一步深入学习打下良好基础。
