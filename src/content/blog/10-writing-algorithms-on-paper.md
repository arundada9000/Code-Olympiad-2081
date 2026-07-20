---
title: How to write an algorithm on paper and get the marks
short: Algorithms on paper
desc: What examiners look for, shown on push, binary search and a proof by induction.
date: 2027-01-01
tags: algorithms, written exam, binary search, induction
---
Plenty of people who can code a stack lose marks writing one. Paper has no compiler to tell you that you forgot the empty case. The examiner is the compiler, and only reports errors a week later.

## Four lines every algorithm has

- **What goes in.** An array A of n sorted numbers, and a value X.
- **What comes out.** The position of X, or -1.
- **The awkward case first.** Empty, full, not found.
- **Numbered steps.** So that "go to step 3" means something.

## Push

This was Group B, question 1. Here is a full answer.

```text
PUSH(S, TOP, MAX, X)
1. If TOP = MAX - 1
       print "Stack overflow" and stop
2. TOP = TOP + 1
3. S[TOP] = X
4. Stop
```

Four lines. Step 1 is where the marks are, and it is the step people leave out. Steps 2 and 3 in the wrong order is the other common loss: it overwrites the item that was on top.

## Binary search

Asked in Group A, and again on the final day.

```text
BINARY-SEARCH(A, n, X)
1. LOW = 0, HIGH = n - 1
2. While LOW <= HIGH
       MID = (LOW + HIGH) / 2, rounded down
       If A[MID] = X, return MID
       If A[MID] < X, LOW = MID + 1
       Else HIGH = MID - 1
3. Return -1
```

Say that the array must be sorted. It is half the question. Then check three spots: `<=` and not `<`, `+ 1`, and `- 1`. Drop any of them and it misses an element or never ends.

Add one line on cost: each step halves what is left, so it takes about log₂ n steps. A thousand items take ten.

## Trace questions

"Trace insertion sort on 4, 3, 1, 10, 2, 16, 8." Draw a table with a row for each pass. Don't describe it in sentences. Underline the sorted part so the examiner can follow without thinking. You can check your table by [stepping through the program](/rounds/written/a/#q5).

## Proofs by induction

There are three parts, and each has its own mark, so label them.

1. **Base step.** Show it for n = 1. Work out both sides.
2. **Assume** it is true for n = k. Write the formula with k.
3. **Show** it for k + 1, using what you assumed.

Most lost marks are in the third part. If you never used the assumption, you haven't done induction. Write "by our assumption" at the spot where you use it.

## Before you move on

Run your answer on the smallest input you can think of: an empty array, a stack with nothing in it, n = 1. It takes twenty seconds, and it is the only testing paper allows.

All [21 written questions](/rounds/?round=written) have worked answers, with the points an examiner ticks.
