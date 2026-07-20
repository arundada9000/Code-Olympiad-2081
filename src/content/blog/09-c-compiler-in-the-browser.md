---
title: A C compiler in the browser, and how it stays honest
short: A compiler in the browser
desc: How the site runs C without a server: tokens, a tree, JavaScript out the other end, and 86 programs checked against gcc.
date: 2027-01-01
tags: compiler, JavaScript, C, how it works
---
Most sites that run C send your code to a server. That costs money, needs a connection, and stops working when somebody forgets to pay. I wanted this one to work on a bus between Butwal and Bhairahawa.

So the compiler is in the page. It is about 2,500 lines of plain JavaScript.

## Four steps

1. **Cut the text into tokens.** `int a=5;` becomes int, a, =, 5, ;. This step also handles `#define` and `#include`.
2. **Build a tree.** `2 + 3 * 4` becomes a plus with a times under it. Precedence lives here.
3. **Check the types.** What is `p + 1` if p points at doubles? The tree needs to know before anything runs.
4. **Write JavaScript.** Each C function becomes a JavaScript one.

## Memory is one long array

C lets you take the address of anything, and JavaScript doesn't. So a program gets 16 megabytes of bytes, and a variable is a position in them. `&a` is that position. `*p` reads four bytes from wherever p says. Arrays, structs and strings all fall out of this, including the mistakes.

Because every access goes through the site's own code, it can notice things. If `i` is 5 and the array has 5 elements, you get a note with the line. gcc compiles the same program and says nothing.

## Stopping a loop that never stops

A browser tab does one thing at a time. `while (1);` would freeze it for good.

The functions it writes are generators, which are JavaScript functions that can pause halfway. Every loop counts down some fuel. When it runs out the program pauses, the page gets a moment to draw and to notice that you pressed Stop, and then it carries on.

The same trick gives the debugger for free. To step one line, pause at every line. `delay()`, `getch()` and waiting for `scanf` are pauses too.

## Is it right?

That's the only question that matters for a site that marks your answers. So there are 86 C programs in the tests, and each one is also run through real gcc. The two outputs have to match, character for character, before anything is published.

The strangest thing to copy was the order of arguments in [that famous printf](/blog/why-7-8-5/). C leaves it open, but a student comparing with the lab computer shouldn't get a different answer here. So this compiler goes right to left, as gcc does.

## The pictures

Once `graphics.h` worked I stopped drawing illustrations. The computer lab on the [front page](/), the cup, the floppy disk and the broken cable are C programs, run by the compiler they advertise. This one is mountains made by a recursive function.

!draw himal A mountain range at sunrise drawn column by column, with snow on the peaks

## What it leaves out

No goto, no files, no C++. If you find C that gcc accepts and this doesn't, [tell me](/help/). The source is [on GitHub](https://github.com/arundada9000/Code-Olympiad-2081).
