---
title: Python output questions that catch C programmers
short: Python traps
desc: Default lists that remember, // with negative numbers, names that share one list, and is against ==.
date: 2027-01-01
tags: Python, output questions, mutable default
---
Python reads like English, so people read it carelessly. These four come up again and again.

## The default list that remembers

```python
def add(x, items=[]):
    items.append(x)
    return items

print(add(1))
print(add(2))
```

```out
[1]
[1, 2]
```

The empty list is made once, when Python reads the `def` line. Every call that leaves `items` out shares that same list.

The usual fix:

```python
def add(x, items=None):
    if items is None:
        items = []
    items.append(x)
    return items
```

## Two names, one list

```python
a = [1, 2, 3]
b = a
c = a[:]
b.append(4)
print(a)
print(c)
```

```out
[1, 2, 3, 4]
[1, 2, 3]
```

`b = a` copies nothing. It puts a second name on the same list. `a[:]` makes a new one.

If you know C pointers, you know this already. Every Python name is a pointer. The language just doesn't draw the star.

## Division rounds down, not toward zero

```python
print(7 // 2)
print(-7 // 2)
print(-7 % 2)
```

```out
3
-4
1
```

C would say -3 and -1. Python rounds toward minus infinity, and the remainder takes the sign of the divisor. Both languages keep the same promise, that quotient times divisor plus remainder gives back the number. They only disagree on which way to round.

## Loops in functions made by loops

```python
fs = [lambda: i for i in range(3)]
print([f() for f in fs])
```

```out
[2, 2, 2]
```

Each lambda remembers the name `i`, not its value at the time. By the time anyone calls them, the loop has finished and `i` is 2. Write `lambda i=i: i` to keep the value.

## A habit that helps

When you see an assignment, ask whether it makes a new thing or a new name for an old thing. When you see a function, ask when each part of it runs: at `def`, or at the call. Those two questions settle most of the [Python papers](/rounds/output/a-python/).

One of them settled our own answer key, too. Group B question 13 was marked wrong in 2025. The [list of corrections](/changelog/) has it.
