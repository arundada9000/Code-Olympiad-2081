# Corrections to the 2025 answer key

All 144 output questions were run on gcc, Java, Python and Node. The questions are unchanged. These answers were wrong on the day.

| Question | 2025 key | What it prints |
|---|---|---|
| Group B, Python, 13 | 9 16 | 9 4 |
| Final day, Java, 25 | Arithmetic Operation | Arithmetic Exception |
| Final day, Java, 22 | ends without the number | Parameterized Constructor: 10 |

Final day core question 16 gives `[5, 7]` as an answer. In that array 7 comes before 5.

Several C questions change a variable twice in one statement. C leaves that undefined, so the published answer is gcc's, and the page says so.

Run the check yourself with `npm run verify`.
