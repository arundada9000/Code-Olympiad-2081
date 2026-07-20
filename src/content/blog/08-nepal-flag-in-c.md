---
title: Drawing the flag of Nepal with graphics.h
short: The flag in C
desc: The constitution gives the flag as geometry steps. That makes it a program waiting to be typed.
date: 2027-01-01
tags: C, graphics.h, flag of Nepal, geometry
---
Most flags are rectangles. Ours comes with instructions. The constitution of Nepal has a schedule that describes the flag as a construction: draw a line AB, draw AC upwards a third longer, mark D so that AD equals AB, join B to D, and so on, step after numbered step.

Steps with numbers are a program. So here it is, in the same `graphics.h` you used in the computer graphics lab.

!draw nepal The flag of Nepal being drawn step by step: guide lines, blue border, crimson shape, white moon and sun

## The shape

Let AB be one unit, along the bottom. AC goes up the staff and is one and a third units. D sits on AC, one unit up. Join B to D.

On BD, mark E one unit from B. BD is the diagonal of a square with side 1, so it is √2 long, and E is easy to find:

```c
float s = sqrt(2);
float ex = 1 - 1 / s, ey = 1 / s;
```

A level line through E gives the bottom edge of the upper triangle. That's the whole outline: five points.

## Screen numbers

On the screen y grows downward and everything is in pixels. Two small functions hide that, so the rest of the program can talk in units.

```c
float ox = 200, oy = 440, unit = 290;

int px(float x) { return ox + x * unit + 0.5; }
int py(float y) { return oy - y * unit + 0.5; }
```

The `+ 0.5` rounds to the nearest pixel instead of always cutting down.

## The moon is two circles

Draw a white circle. Draw a crimson one on top, moved up a little. What is left is a crescent. The rays are a star with sixteen points sitting in it.

## The sun is one loop

Twelve rays means 24 corners, taking turns between a long radius and a short one.

```c
for (int i = 0; i < points * 2; i++) {
    float a = i * M_PI / points + M_PI / 2, r = i % 2 ? in : out;
    p[2 * i] = px(x + r * cos(a));
    p[2 * i + 1] = py(y + r * sin(a));
}
fillpoly(points * 2, p);
```

`i % 2 ? in : out` is all it takes. The moon uses the same function with 16.

## What isn't exact

The schedule places the moon and sun with more construction lines than I used. My outline follows the steps. The sizes of the moon and sun are measured by eye from the official drawing, and the border is a little simplified at the corners. If you work through the rest of the steps, [open the program](/compiler/?open=nepal.c) and replace my numbers with yours.
