---
title: 1, 4, 3, 2: the JavaScript event loop in one question
short: The event loop
desc: Why a promise beats a zero-second timer, with the two queues drawn out.
date: 2027-01-01
tags: JavaScript, event loop, promises, output questions
---
If a JavaScript paper has `setTimeout` in it, this is the question it is really asking.

```javascript
console.log(1);
setTimeout(() => console.log(2), 0);
Promise.resolve().then(() => console.log(3));
console.log(4);
```

```out
1
4
3
2
```

The timer was set for zero milliseconds and still came last.

## One worker, two queues

JavaScript does one thing at a time. Anything that has to wait goes in a queue. There are two of them, and they aren't equal.

```text
Now          Small jobs (promises)      Big jobs (timers, clicks)
-----------  -------------------------  --------------------------
log 1
             then -> log 3
                                        timeout -> log 2
log 4
```

The rule has three parts.

1. Finish the code that is running, all of it.
2. Empty the small queue, including anything added while emptying it.
3. Take one big job. Then go back to 2.

So 1 and 4 print at once, 3 is next from the small queue, and 2 waits for its turn in the big one. Zero milliseconds means "as soon as possible", and possible starts after step 2.

## async is the same thing

```javascript
async function f() {
  console.log("a");
  await null;
  console.log("b");
}
f();
console.log("c");
```

```out
a
c
b
```

Everything up to `await` runs immediately, as in any function. Everything after it is a small job. Read `await` as "the rest of this function goes in the queue".

## var in a loop

The other favourite mixes timers with `var`.

```javascript
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i), 0);
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j), 0);
```

```out
3
3
3
0
1
2
```

`var` gives the whole loop one `i`, and the timers run after it has reached 3. `let` gives every turn its own `j`.

## Solving one on paper

Draw three columns as above. Walk through the code once, putting each line in its column. Then read column one top to bottom, column two, column three. It takes a minute and it is never wrong.

Practise on the [JavaScript papers](/rounds/output/final-javascript/).
