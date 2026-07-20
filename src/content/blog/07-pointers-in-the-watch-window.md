---
title: Pointers, by watching them move
short: Watching pointers
desc: Skip the metaphors. Step through four small programs and see where each pointer points.
date: 2027-01-01
tags: C, pointers, debugger
---
People explain pointers with houses and addresses, lockers and keys. Then you meet `*p++` and the locker is no help.

Watching one works better. Every program here has a **Run this** button. Press it, then press **Step** and keep an eye on the Watch tab.

## One box pointing at another

```c
#include <stdio.h>
int main() {
    int a = 20;
    int *p = &a;
    *p = 81;
    printf("%d\n", a);
    return 0;
}
```

```out
81
```

In Watch, `p` reads `→ a`. That is all a pointer is: a variable whose value is the place of another variable. `*p = 81` means "go there and write 81". Nobody mentioned `a` on that line, and `a` changed.

## Why swap needs them

```c
#include <stdio.h>
void bad(int x, int y) {
    int t = x;
    x = y;
    y = t;
}
void good(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
int main() {
    int a = 1, b = 2;
    bad(a, b);
    printf("%d %d\n", a, b);
    good(&a, &b);
    printf("%d %d\n", a, b);
    return 0;
}
```

```out
1 2
2 1
```

Step into `bad` and watch x and y trade values correctly. They are copies. When the function ends they vanish, and a and b never knew.

Step into `good` and Watch shows `x → a` and `y → b`. Now the trade reaches home.

## Walking an array

```c
#include <stdio.h>
int main() {
    int a[4] = {5, 10, 15, 20};
    int *p = a;
    while (p < a + 4) {
        printf("%d ", *p);
        p++;
    }
    return 0;
}
```

```out
5 10 15 20
```

Watch `p` go from `→ a[0]` to `→ a[1]`. It moved one element, which is 4 bytes. C multiplies by the size of the thing for you. That is why `a[i]` and `*(a + i)` are the same.

## Now *p++

```c
#include <stdio.h>
int main() {
    int a[3] = {10, 20, 30};
    int *p = a;
    int x = *p++;
    int y = (*p)++;
    printf("%d %d %d\n", x, y, *p);
    return 0;
}
```

```out
10 20 21
```

`*p++` reads what p points at, then moves **p**. `(*p)++` reads what p points at, then raises **the number**. In Watch, the first one moves the arrow and the second changes a box. Once you have seen that, the brackets stop looking optional.

## The one that crashes

```c
int *p;
*p = 5;
```

`p` was never given a place, so it holds whatever was in memory. On this site's compiler you get a message with the line number. On a real machine you may get a crash, or worse, no crash.

Give every pointer a place, or give it NULL.

There is more to step through in the [compiler](/compiler/?open=pointers.c).
