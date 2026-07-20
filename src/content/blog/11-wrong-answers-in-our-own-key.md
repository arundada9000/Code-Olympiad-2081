---
title: We ran our own answer key again. Some of it was wrong
short: Our key was wrong
desc: Every output question from 2025, run on real compilers two years later. What failed, and what it says about checking by hand.
date: 2027-01-01
tags: answer key, testing, contest organising
---
For January 2025 our club wrote 144 output questions in four languages, made an answer key, and held a contest with it.

For this version of the site I ran all 144 on real toolchains: gcc, Java, Python and Node. Most of the key held up. Three answers didn't.

## The three

**Group B, Python 13.** The key said 9 16. Python prints 9 4.

**Final day, Java 25.** The key said "Arithmetic Operation". The program prints "Arithmetic Exception". One word off, and the kind of word your hand writes by itself.

**Final day, Java 22.** The key gave the constructor's message and left off the number at the end.

One more was in core programming. Final day question 16 gives `[5, 7]` as an answer, and in that array the 7 comes before the 5. They were never next to each other in that order.

If you lost a mark to one of these, you were right. I'm sorry it took two years.

## The ones that depend

Some C questions don't have one answer. Changing a variable twice in a statement is [undefined](/blog/why-7-8-5/), so gcc's answer is a fact about gcc. Those questions are still here, because they make people argue in a useful way, but each now says it depends on the compiler.

## If you are writing a paper

- **Run every program. Paste the output.** Don't type it. Two of the three mistakes are typing mistakes.
- **Use the compiler the hall will use,** and name it on the question paper.
- **Run it on a second compiler.** If they disagree, you've found undefined behaviour. Change the question, or say so.
- **Give the paper to someone who didn't write it.** Authors read what they meant.
- **Keep the programs as files.** Ours had turned into screenshots for part of the final day, and I had to type them out again from pictures.

The site now checks itself. The answers come from the compilers, the sample programs in these posts run each time the site is built, and a wrong one stops the build.

The questions haven't been changed. The [corrections](/changelog/) are listed in one place.
