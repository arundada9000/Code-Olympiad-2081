---
title: Nine C output traps, each in a few lines
short: Nine C output traps
desc: sizeof 'A', switch without break, static locals, the comma, strings that end early. Short programs and what they really print.
date: 2027-01-01
tags: C, output questions, sizeof, switch, static
---
Output questions reuse the same small set of tricks. Learn nine and you will recognise most of a paper. Cover the output and guess before you look.

## 1. A character is an int

```c
#include <stdio.h>
int main() {
    char c = 'A';
    printf("%d %d\n", (int)sizeof('A'), (int)sizeof(c));
    return 0;
}
```

```out
4 1
```

`'A'` on its own is an int in C, so it takes 4 bytes. Put it in a char and it takes 1. In C++ both are 1.

## 2. switch falls through

```c
#include <stdio.h>
int main() {
    int n = 2;
    switch (n) {
        case 1: printf("one ");
        case 2: printf("two ");
        case 3: printf("three ");
        default: printf("other");
    }
    return 0;
}
```

```out
two three other
```

A case label is a place to jump to, not a box with walls. Without `break` the program keeps walking.

## 3. One equals sign

```c
#include <stdio.h>
int main() {
    int x = 10;
    if (x = 0)
        printf("yes ");
    printf("%d\n", x);
    return 0;
}
```

```out
0
```

`x = 0` stores 0 and has the value 0, which is false. The `if` never runs, and x has quietly changed.

## 4. Dividing whole numbers

```c
#include <stdio.h>
int main() {
    printf("%d %.2f %.2f\n", 7 / 2, (float)(7 / 2), 7 / 2.0);
    return 0;
}
```

```out
3 3.00 3.50
```

The cast in the middle arrives too late. The division has already thrown the half away.

## 5. static remembers

```c
#include <stdio.h>
int count() {
    static int n = 0;
    n++;
    return n;
}
int main() {
    count();
    count();
    printf("%d\n", count());
    return 0;
}
```

```out
3
```

A static variable is set up once and lives until the program ends.

## 6. && stops early

```c
#include <stdio.h>
int main() {
    int a = 0, b = 5;
    if (a && ++b)
        printf("in ");
    printf("%d\n", b);
    return 0;
}
```

```out
5
```

The left side is false, so the answer is known. The right side is never looked at, and b is never raised.

## 7. Semicolon after for

```c
#include <stdio.h>
int main() {
    int i;
    for (i = 0; i < 5; i++);
        printf("%d ", i);
    return 0;
}
```

```out
5
```

The loop's body is the lone semicolon. The printf only looks indented.

## 8. printf returns a number

```c
#include <stdio.h>
int main() {
    int n = printf("2081");
    printf(" %d\n", n);
    return 0;
}
```

```out
2081 4
```

It returns how many characters it printed.

## 9. Arrays shrink in functions

```c
#include <stdio.h>
void f(int a[]) {
    printf("%d\n", (int)sizeof(a));
}
int main() {
    int a[10];
    printf("%d ", (int)sizeof(a));
    f(a);
    return 0;
}
```

```out
40 8
```

Inside `f`, a is only an address. An address is 8 bytes on a 64-bit machine, so always pass the length too.

Every one of these, dressed differently, is somewhere in [Group A](/rounds/output/a-c/), [Group B](/rounds/output/b-c/) or the [final day](/rounds/output/final-c/) papers.
