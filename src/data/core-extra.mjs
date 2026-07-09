// Everything the 2025 question sheet left out: input format, tests, hints, the idea, a solution.
// `sol` is the body that replaces the TODO in the starter. Expected outputs come from running it
// (scripts/make-tests.mjs), and the sheet's own examples are checked against it.
const INT = (v, d) => ({ fmt: d || `One whole number.`, read: `    int ${v};\n    scanf("%d", &${v});` });
const ARR = (extra = "", d = "") => ({ fmt: `First n, then n whole numbers.${d ? " " + d : ""}`, read: `    int n;\n    scanf("%d", &n);\n    int a[n];\n    for (int i = 0; i < n; i++)\n        scanf("%d", &a[i]);${extra}` });
const STR = (d) => ({ fmt: d || "One word.", read: `    char s[200];\n    scanf("%199s", s);` });
const MAT = { fmt: "First n, then an n by n grid of whole numbers.", read: `    int n;\n    scanf("%d", &n);\n    int m[20][20];\n    for (int i = 0; i < n; i++)\n        for (int j = 0; j < n; j++)\n            scanf("%d", &m[i][j]);` };
const P = `    for (int i = 0; i < n; i++)\n        printf("%d ", a[i]);`;

export const extra = {
  a: [
    { topic: "basics", level: 1, io: { fmt: "Nothing. The program takes no input.", read: "" }, old: null, out: 'Print Code Olympiad 2081\\n with the backslash and the n showing, and the double quotes around it.',
      tests: [["", '"Code Olympiad 2081\\n"']], hints: ["Inside a string, a backslash starts a code like \\n. How do you ask for a real backslash?", 'Write \\\\ for a backslash and \\" for a quote.'],
      idea: "The compiler reads \\n as a new line before printf ever sees it. To print the two characters themselves, escape the backslash with another one.", cost: "O(1)",
      sol: `    printf("\\"Code Olympiad 2081\\\\n\\"");` },
    { topic: "numbers", level: 2, io: INT("n"), old: "armstrong.c", out: "True or False.", tests: [["153", "True"], ["123", "False"], "9474", "1", "9475", "10", "548834"],
      hints: ["You need the number of digits before you can raise anything to that power, so go over the number twice.", "Keep a copy of n. The digit loop destroys the original."],
      idea: "Count the digits by dividing by 10 until nothing is left. Then take the digits again, raise each to that count with a small multiply loop, and add. A loop is safer than pow(), which works in decimals and can land on 124.9999.", cost: "O(d²) for d digits",
      sol: `    int digits = 0, sum = 0;
    for (int t = n; t > 0; t /= 10)
        digits++;
    for (int t = n; t > 0; t /= 10) {
        int p = 1;
        for (int i = 0; i < digits; i++)
            p *= t % 10;
        sum += p;
    }
    printf(sum == n ? "True" : "False");` },
    { topic: "basics", level: 1, io: { fmt: "Two characters with a space between them.", read: `    char a, b;\n    scanf(" %c %c", &a, &b);` }, old: "swap-two-variable.c", out: "The two characters in their new order.", tests: [["A B", "B A"], "x y", "9 z", "Q Q"],
      hints: ["A char is a small number. Numbers can be added and subtracted.", "XOR works too: a ^= b; b ^= a; a ^= b;"],
      idea: "XOR the two together and each one can be recovered from the mix. It works even when both characters are equal, as long as they are two different variables.", cost: "O(1)",
      sol: `    a ^= b;
    b ^= a;
    a ^= b;
    printf("%c %c", a, b);` },
    { topic: "arrays", level: 2, io: { fmt: "First n, then n-1 different numbers from 1 to n.", read: `    int n;\n    scanf("%d", &n);` }, old: "missing-number.c", out: "The missing number.", tests: [["5\n1 2 4 5", "3"], "2\n2", "6\n6 5 4 3 1", "1\n", "10\n1 2 3 4 5 6 7 8 9"],
      hints: ["You know what the numbers should add up to if none were missing.", "The full sum is n * (n + 1) / 2."],
      idea: "Start from the sum of 1 to n and subtract every number as you read it. Whatever is left is the missing one. No array needed.", cost: "O(n) time, O(1) memory",
      sol: `    long long left = (long long)n * (n + 1) / 2;
    for (int i = 1; i < n; i++) {
        int x;
        scanf("%d", &x);
        left -= x;
    }
    printf("%lld", left);` },
    { topic: "arrays", level: 2, io: ARR(), old: "alternative-array-rearranging.c", out: "The rearranged numbers with spaces between them.", tests: [["5\n1 2 3 4 5", "5 1 4 2 3"], "9\n3 2 1 5 6 8 7 4 9", "1\n7", "4\n-1 -2 -3 -4", "6\n2 2 1 1 3 3"],
      hints: ["The order is easy to read off once the array is sorted.", "Keep one index at each end and take turns."],
      idea: "Sort, then walk inwards from both ends: largest, smallest, second largest, second smallest.", cost: "O(n²) with the simple sort below",
      sol: `    for (int i = 0; i < n; i++)
        for (int j = 0; j + 1 < n - i; j++)
            if (a[j] > a[j + 1]) {
                int t = a[j];
                a[j] = a[j + 1];
                a[j + 1] = t;
            }
    int lo = 0, hi = n - 1;
    for (int i = 0; i < n; i++)
        printf("%d ", i % 2 == 0 ? a[hi--] : a[lo++]);` },
    { topic: "arrays", level: 2, io: ARR(`\n    int k;\n    scanf("%d", &k);`, "The last number is K."), old: "rotating-an-array.c", out: "The rotated numbers with spaces between them.", tests: [["5\n1 2 3 4 5\n2", "4 5 1 2 3"], "5\n1 2 3 4 5\n0", "3\n1 2 3\n7", "4\n9 8 7 6\n4", "1\n5\n3"],
      hints: ["K can be bigger than n. What does rotating by n do?", "The number that lands at position i came from position i - k."],
      idea: "Rotating n times changes nothing, so only k % n matters. To print the result without moving anything, start reading at n - k and wrap around.", cost: "O(n)",
      sol: `    k %= n;
    for (int i = 0; i < n; i++)
        printf("%d ", a[(i - k + n) % n]);` },
    { topic: "arrays", level: 1, io: ARR(), old: "check-array-sorted.c", out: "True or False.", tests: [["4\n1 2 3 4", "True"], ["4\n1 3 2 4", "False"], "1\n5", "4\n2 2 2 2", "3\n3 2 1", "5\n1 2 3 4 0"],
      hints: ["You only ever need to compare neighbours.", "One bad pair is enough to answer False."],
      idea: "An array is sorted when no element is smaller than the one before it. Equal neighbours are fine, because the question says non-decreasing.", cost: "O(n)",
      sol: `    int sorted = 1;
    for (int i = 1; i < n; i++)
        if (a[i] < a[i - 1])
            sorted = 0;
    printf(sorted ? "True" : "False");` },
    { topic: "numbers", level: 1, io: INT("n"), old: "print-factors.c", out: "The factors in increasing order, separated by a comma and a space.", tests: [["12", "1, 2, 3, 4, 6, 12"], ["7", "1, 7"], "1", "36", "100"],
      hints: ["A factor divides n with nothing left over.", "Print the comma before every factor except the first."],
      idea: "Try every number from 1 to n. Printing the separator before each item, rather than after, avoids the stray comma at the end.", cost: "O(n)",
      sol: `    for (int i = 1; i <= n; i++)
        if (n % i == 0)
            printf(i == 1 ? "%d" : ", %d", i);` },
    { topic: "sorting", level: 2, io: ARR("", "Every number is 0, 1 or 2."), old: "sorting-0s-1s-2s.c", out: "The sorted numbers with spaces between them.", tests: [["7\n0 1 2 1 0 2 1", "0 0 1 1 1 2 2"], "3\n2 1 0", "4\n1 1 1 1", "1\n2", "6\n2 0 2 0 2 0"],
      hints: ["There are only three possible values, so you don't have to compare anything.", "Count how many of each there are."],
      idea: "Count the 0s, 1s and 2s, then write that many of each. The 2081 answer uses the Dutch national flag method, which does it in one pass with three markers.", cost: "O(n)",
      sol: `    int count[3] = {0};
    for (int i = 0; i < n; i++)
        count[a[i]]++;
    for (int v = 0; v < 3; v++)
        while (count[v]-- > 0)
            printf("%d ", v);` },
    { topic: "arrays", level: 2, io: ARR(), old: "move-zero-to-end.c", out: "The numbers with every zero at the end.", tests: [["5\n1 0 2 0 3", "1 2 3 0 0"], "5\n0 1 0 3 12", "3\n0 0 0", "4\n4 3 2 1", "1\n0"],
      hints: ["Keep a marker for where the next non-zero number belongs.", "After the non-zero numbers are in place, fill the rest with zeros."],
      idea: "Walk through once, copying each non-zero number to the marker and moving the marker on. The marker never overtakes the reader, so nothing is overwritten too early.", cost: "O(n) time, in place",
      sol: `    int pos = 0;
    for (int i = 0; i < n; i++)
        if (a[i] != 0)
            a[pos++] = a[i];
    while (pos < n)
        a[pos++] = 0;
${P}` },
  ],
  b: [
    { topic: "numbers", level: 1, io: INT("n"), old: "sum-of-n.c", out: "The sum.", tests: [["5", "15"], ["10", "55"], "1", "100", "100000"],
      hints: ["A loop works. So does a formula.", "For N = 100000 the sum is about 5 billion. Will that fit in an int?"],
      idea: "N(N+1)/2 gives the answer at once. The trap is size: int stops a little above 2 billion, so do the sum in long long.", cost: "O(1)",
      sol: `    printf("%lld", (long long)n * (n + 1) / 2);` },
    { topic: "basics", level: 1, io: INT("n"), old: "fizzbuzz.c", out: "The sequence on one line with spaces.", tests: [["10", "1 2 Code 4 Olympiad Code 7 8 Code Olympiad"], "15", "1", "3", "30"],
      hints: ["Which test has to come first: 3, 5, or both?", "A number divisible by both 3 and 5 is divisible by 15."],
      idea: "Check the strictest condition first. If you test 3 before 15, the number 15 prints Code and never reaches CodeOlympiad.", cost: "O(n)",
      sol: `    for (int i = 1; i <= n; i++) {
        if (i % 15 == 0)
            printf("CodeOlympiad ");
        else if (i % 3 == 0)
            printf("Code ");
        else if (i % 5 == 0)
            printf("Olympiad ");
        else
            printf("%d ", i);
    }` },
    { topic: "arrays", level: 1, io: ARR(), old: "print-alternating-elements.c", out: "Every other element, separated by a comma and a space.", tests: [["5\n1 2 3 4 5", "1, 3, 5"], "1\n9", "4\n10 20 30 40", "2\n7 8"],
      hints: ["The step in a for loop doesn't have to be i++."],
      idea: "Step by two: 0, 2, 4 and so on.", cost: "O(n)",
      sol: `    for (int i = 0; i < n; i += 2)
        printf(i == 0 ? "%d" : ", %d", a[i]);` },
    { topic: "numbers", level: 1, io: INT("x"), old: "reverse-an-integer.c", out: "The reversed number.", tests: [["12345", "54321"], ["100", "1"], "7", "-567", "1200340"],
      hints: ["x % 10 gives the last digit. x / 10 removes it.", "Before adding a digit to the result, multiply the result by 10."],
      idea: "Peel digits off the right of x and push them onto the right of the result. Leading zeros vanish on their own because 0 * 10 + 1 is just 1. In C, % keeps the sign, so negative numbers work too.", cost: "O(digits)",
      sol: `    long long r = 0;
    while (x != 0) {
        r = r * 10 + x % 10;
        x /= 10;
    }
    printf("%lld", r);` },
    { topic: "numbers", level: 1, io: INT("n"), old: "single-digit.c", out: "The single digit.", tests: [["9875", "2"], "5", "999999999", "18", "1000000000"],
      hints: ["One loop adds the digits. Another keeps going while the answer has more than one digit."],
      idea: "Nest two loops, or use a fact about remainders: the answer is 1 + (n - 1) % 9 for any n above 0. This is called the digital root.", cost: "O(digits)",
      sol: `    while (n > 9) {
        int sum = 0;
        while (n > 0) {
            sum += n % 10;
            n /= 10;
        }
        n = sum;
    }
    printf("%d", n);` },
    { topic: "strings", level: 1, io: { fmt: "A word, then the character to use.", read: `    char s[200], c;\n    scanf("%199s %c", s, &c);` }, old: "replace-vowels.c", out: "The word with its vowels replaced.", tests: [["hello *", "h*ll*"], ["world #", "w#rld"], "AEIOUxyz _", "rhythm *", "Bhairahawa -"],
      hints: ["A string ends at the character '\\0'. Loop until you reach it.", "Remember capital vowels."],
      idea: "Visit every character and test it against the vowels. strchr(\"aeiouAEIOU\", s[i]) asks \"is this character in that list?\" in one call.", cost: "O(length)",
      inc: "#include <string.h>",
      sol: `    for (int i = 0; s[i] != '\\0'; i++)
        if (strchr("aeiouAEIOU", s[i]))
            s[i] = c;
    printf("%s", s);` },
    { topic: "numbers", level: 2, io: INT("n"), old: "power-of-two.c", out: "True or False.", tests: [["16", "True"], ["18", "False"], "1", "1073741824", "1000000000", "6", "2"],
      hints: ["Write 16 and 15 in binary, one above the other.", "What is n & (n - 1) when n has a single 1 bit?"],
      idea: "A power of two has exactly one 1 in binary. Subtracting 1 flips that bit and everything below it, so n & (n - 1) comes out as 0.", cost: "O(1)",
      sol: `    printf(n > 0 && (n & (n - 1)) == 0 ? "True" : "False");` },
    { topic: "arrays", level: 1, io: ARR(), old: null, out: "Three counts, written exactly like the example.", tests: [["6\n1 -2 0 3 -4 0", "Positive = 2, Negative = 2, Zeros = 2"], "1\n0", "3\n5 6 7", "4\n-1 -2 -3 0"],
      hints: ["Three counters, one loop."], idea: "Every number is exactly one of the three, so an if / else if / else covers them all.", cost: "O(n)",
      sol: `    int pos = 0, neg = 0, zero = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] > 0)
            pos++;
        else if (a[i] < 0)
            neg++;
        else
            zero++;
    }
    printf("Positive = %d, Negative = %d, Zeros = %d", pos, neg, zero);` },
    { topic: "strings", level: 2, io: STR(), old: "non-repeating.c", out: "The character, or -1.", tests: [["swiss", "w"], ["aabbcc", "-1"], "tomato", "x", "level", "programming"],
      hints: ["You can't know a letter is unique until you have seen the whole word.", "Go through the word twice: once to count, once to look."],
      idea: "First pass: count every character in an array of 256. Second pass, in the original order: the first one with a count of 1 wins.", cost: "O(length)",
      sol: `    int count[256] = {0};
    for (int i = 0; s[i]; i++)
        count[(unsigned char)s[i]]++;
    for (int i = 0; s[i]; i++)
        if (count[(unsigned char)s[i]] == 1) {
            printf("%c", s[i]);
            return 0;
        }
    printf("-1");` },
    { topic: "numbers", level: 1, io: INT("n"), old: "largest-digit.c", out: "The largest digit.", tests: [["12345", "5"], ["987", "9"], "0", "1000000", "4444"],
      hints: ["Remember the best digit seen so far."], idea: "Take digits off the right and keep the largest.", cost: "O(digits)",
      sol: `    int best = 0;
    while (n > 0) {
        if (n % 10 > best)
            best = n % 10;
        n /= 10;
    }
    printf("%d", best);` },
  ],
  final: [
    { topic: "numbers", level: 1, io: INT("y"), old: "check-leap-year.c", out: "True or False.", tests: [["2020", "True"], ["2021", "False"], "1900", "2000", "2400", "4", "2100"],
      hints: ["1900 was not a leap year. 2000 was.", "Divisible by 4, except centuries, except every fourth century."],
      idea: "Divisible by 4 and not by 100, or divisible by 400. Most wrong answers forget 1900.", cost: "O(1)",
      sol: `    printf((y % 4 == 0 && y % 100 != 0) || y % 400 == 0 ? "True" : "False");` },
    { topic: "strings", level: 2, io: STR("A string of ( and )."), old: "balanced-paranthesis.c", out: "True or False.", tests: [["()()", "True"], ["(()", "False"], "((()))", ")(", "(", "())(()", "(()(()))"],
      hints: ["With only one kind of bracket, a counter can replace a stack.", ")( has equal numbers of both. Why is it still wrong?"],
      idea: "Add 1 for ( and take 1 away for ). The count must end at zero and must never dip below it on the way.", cost: "O(length)",
      sol: `    int depth = 0, ok = 1;
    for (int i = 0; s[i]; i++) {
        depth += s[i] == '(' ? 1 : -1;
        if (depth < 0)
            ok = 0;
    }
    printf(ok && depth == 0 ? "True" : "False");` },
    { topic: "numbers", level: 1, io: INT("n"), old: "Counting-setbits.c", out: "How many 1s.", tests: [["5", "2"], ["8", "1"], "500", "1000000000", "1", "1023"],
      hints: ["n % 2 is the last binary digit. n / 2 removes it.", "n &= n - 1 removes one 1 at a time."],
      idea: "Each n &= n - 1 wipes out the lowest 1 bit, so the loop runs once per 1 rather than once per digit. This is Kernighan's trick.", cost: "O(number of 1s)",
      sol: `    int count = 0;
    while (n) {
        n &= n - 1;
        count++;
    }
    printf("%d", count);` },
    { topic: "matrix", level: 3, io: MAT, old: "traverse-matrix-spiral.c", out: "The numbers in spiral order with spaces.", tests: [["3\n1 2 3\n4 5 6\n7 8 9", "1 2 3 6 9 8 7 4 5"], "1\n5", "2\n1 2\n3 4", "4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n13 14 15 16"],
      hints: ["Keep four walls: top, bottom, left and right.", "After walking along a wall, move it inwards."],
      idea: "Walk right along the top, down the right, left along the bottom, up the left, pulling each wall in as you finish with it. For a grid that isn't square, check the walls haven't crossed before the last two walks.", cost: "O(n²)",
      sol: `    int top = 0, bottom = n - 1, left = 0, right = n - 1;
    while (top <= bottom && left <= right) {
        for (int j = left; j <= right; j++)
            printf("%d ", m[top][j]);
        top++;
        for (int i = top; i <= bottom; i++)
            printf("%d ", m[i][right]);
        right--;
        if (top <= bottom)
            for (int j = right; j >= left; j--)
                printf("%d ", m[bottom][j]);
        bottom--;
        if (left <= right)
            for (int i = bottom; i >= top; i--)
                printf("%d ", m[i][left]);
        left++;
    }` },
    { topic: "strings", level: 2, io: STR(), old: "string-compression.c", out: "The compressed string, or the original if compressing doesn't make it shorter.", tests: [["aaabbbccc", "a3b3c3"], ["abcd", "abcd"], "aaaaaaaaaaaa", "a", "aab", "zzzzyyx"],
      hints: ["Count how long each run of equal letters is.", "Build the answer in a second array, then compare lengths."],
      idea: "Jump from run to run, writing the letter and its count. The second example shows the catch: abcd would become a1b1c1d1, which is longer, so the original is kept.", cost: "O(length)",
      inc: "#include <string.h>",
      sol: `    char out[500] = "";
    int len = 0;
    for (int i = 0; s[i]; ) {
        int run = 1;
        while (s[i + run] == s[i])
            run++;
        len += sprintf(out + len, "%c%d", s[i], run);
        i += run;
    }
    printf("%s", len < (int)strlen(s) ? out : s);` },
    { topic: "matrix", level: 3, io: MAT, old: "rotating-matrix.c", out: "The rotated grid, one row per line.", tests: [["2\n1 2\n3 4", "3 1\n4 2"], "3\n1 2 3\n4 5 6\n7 8 9", "1\n8", "4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n13 14 15 16"],
      hints: ["Flip the grid over its diagonal and see what is left to do.", "Transpose, then reverse every row."],
      idea: "Two easy moves make one hard one: swap m[i][j] with m[j][i], then mirror each row. Start the inner loop at i + 1, or every pair swaps twice and nothing changes.", cost: "O(n²), in place",
      sol: `    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {
            int t = m[i][j];
            m[i][j] = m[j][i];
            m[j][i] = t;
        }
    for (int i = 0; i < n; i++) {
        for (int j = n - 1; j >= 0; j--)
            printf("%d ", m[i][j]);
        printf("\\n");
    }` },
    { topic: "arrays", level: 2, io: ARR("", "They are already sorted."), old: "remove-duplicates.c", out: "The numbers that remain.", tests: [["5\n1 1 2 2 3", "1 2 3"], "8\n0 0 1 1 2 3 3 4", "1\n9", "4\n5 5 5 5", "3\n1 2 3"],
      hints: ["In a sorted array, duplicates always sit next to each other."],
      idea: "Keep an element only if it differs from the last one kept.", cost: "O(n), in place",
      sol: `    int k = 1;
    for (int i = 1; i < n; i++)
        if (a[i] != a[k - 1])
            a[k++] = a[i];
    for (int i = 0; i < k; i++)
        printf("%d ", a[i]);` },
    { topic: "dynamic programming", level: 3, io: INT("n"), old: "reduce-to-1.c", out: "The fewest operations.", tests: [["10", "3"], ["7", "3"], "1", "2", "28", "1000"],
      hints: ["Always dividing when you can is not the best plan. Try 10.", "If you knew the answer for every smaller number, how would you get this one?"],
      idea: "Build up from 1. The answer for i is one more than the best of i-1, i/2 and i/3, where those are allowed. Greedy fails on 10: 10, 5, 4, 2, 1 takes four steps, while 10, 9, 3, 1 takes three.", cost: "O(n) time and memory",
      sol: `    int best[n + 1];
    best[1] = 0;
    for (int i = 2; i <= n; i++) {
        best[i] = best[i - 1];
        if (i % 2 == 0 && best[i / 2] < best[i])
            best[i] = best[i / 2];
        if (i % 3 == 0 && best[i / 3] < best[i])
            best[i] = best[i / 3];
        best[i]++;
    }
    printf("%d", best[n]);` },
    { topic: "stack", level: 3, io: ARR(), old: "next-greate-element.c", out: "The next greater element for each, or -1.", tests: [["4\n4 5 2 10", "5 10 10 -1"], "5\n3 5 2 6 9", "3\n3 2 1", "1\n1", "4\n2 2 3 3"],
      hints: ["Two loops will pass. Can you do it in one?", "Work from the right and keep a stack of candidates."],
      idea: "Going right to left, throw away anything on the stack that isn't bigger than the current number: it is hidden behind it for everyone further left. The top of what remains is the answer.", cost: "O(n) with a stack",
      sol: `    int stack[n], top = -1, next[n];
    for (int i = n - 1; i >= 0; i--) {
        while (top >= 0 && stack[top] <= a[i])
            top--;
        next[i] = top >= 0 ? stack[top] : -1;
        stack[++top] = a[i];
    }
    for (int i = 0; i < n; i++)
        printf("%d ", next[i]);` },
    { topic: "arrays", level: 2, io: ARR(), old: "majority-element.c", out: "The majority element.", tests: [["5\n1 2 3 3 3", "3"], "5\n1 1 2 1 2", "1\n4", "7\n2 2 1 1 1 2 2", "3\n-5 -5 0"],
      hints: ["Imagine cancelling out pairs of different numbers.", "Keep one candidate and one counter."],
      idea: "Boyer-Moore voting. Each different number cancels one vote for the candidate. A true majority has more votes than everyone else combined, so it survives.", cost: "O(n) time, O(1) memory",
      sol: `    int pick = 0, votes = 0;
    for (int i = 0; i < n; i++) {
        if (votes == 0)
            pick = a[i];
        votes += a[i] == pick ? 1 : -1;
    }
    printf("%d", pick);` },
    { topic: "arrays", level: 2, io: ARR("", "Each is between 1 and n."), old: "duplicates.c", out: "The repeated numbers in increasing order, each once. Print nothing if there are none.", tests: [["8\n4 3 2 7 8 2 3 1", "2 3"], "3\n1 2 3", "4\n2 2 2 2", "6\n6 6 1 1 3 3"],
      hints: ["Every value from 1 to n can be used as an index.", "Count them, then report the ones seen twice or more."],
      idea: "Because the values fit the range 1 to n, an array of n + 1 counters is enough. The 2081 answer saves that memory by flipping signs inside the array.", cost: "O(n)",
      sol: `    int count[n + 1];
    for (int i = 0; i <= n; i++)
        count[i] = 0;
    for (int i = 0; i < n; i++)
        count[a[i]]++;
    for (int v = 1; v <= n; v++)
        if (count[v] > 1)
            printf("%d ", v);` },
    { topic: "strings", level: 2, io: STR("A Roman numeral in capitals."), old: "roman-to-integer.c", out: "The number.", tests: [["III", "3"], ["IV", "4"], "MCMXCIV", "LVIII", "CX", "MMXXV", "XL"],
      hints: ["Write a small function that gives the value of one letter.", "When is a letter subtracted instead of added?"],
      idea: "Add every letter's value, except when the next letter is worth more. Then subtract it. That one rule covers IV, IX, XL, XC, CD and CM.", cost: "O(length)",
      top: `int value(char c) {
    switch (c) {
        case 'I': return 1;
        case 'V': return 5;
        case 'X': return 10;
        case 'L': return 50;
        case 'C': return 100;
        case 'D': return 500;
        case 'M': return 1000;
    }
    return 0;
}`,
      sol: `    int total = 0;
    for (int i = 0; s[i]; i++) {
        if (value(s[i]) < value(s[i + 1]))
            total -= value(s[i]);
        else
            total += value(s[i]);
    }
    printf("%d", total);` },
    { topic: "arrays", level: 1, io: ARR(`\n    int x;\n    scanf("%d", &x);`, "The last number is the one to count."), old: "count-occurence.c", out: "How many times it appears.", tests: [["5\n1 2 3 2 2\n2", "3"], ["4\n4 5 6 7\n3", "0"], "1\n1\n1", "4\n0 0 0 0\n0"],
      hints: ["One loop, one counter."], idea: "Compare each element with x and count the matches.", cost: "O(n)",
      sol: `    int count = 0;
    for (int i = 0; i < n; i++)
        if (a[i] == x)
            count++;
    printf("%d", count);` },
    { topic: "numbers", level: 1, io: INT("n"), old: "perfect-square.c", out: "True or False.", tests: [["16", "True"], ["20", "False"], "1", "1000000", "999999999", "2"],
      hints: ["Try 1, 2, 3... until the square is big enough.", "sqrt gives a decimal. Turn it back into a whole number and check."],
      idea: "Count r up while r * r is smaller than n, then see if it landed exactly. Using long long for the product keeps it from overflowing near the top of the range.", cost: "O(√n)",
      sol: `    long long r = 0;
    while (r * r < n)
        r++;
    printf(r * r == n ? "True" : "False");` },
    { topic: "dynamic programming", level: 3, io: ARR(), old: "maximum-subarray-sum.c", out: "The largest sum.", tests: [["9\n-2 1 -3 4 -1 2 1 -5 4", "6"], "1\n-7", "3\n-3 -1 -2", "5\n1 2 3 4 5", "10\n-2 1 -3 -4 -1 2 1 -5 -4 5"],
      hints: ["At each number you have one choice: join the run so far, or start fresh.", "What should the answer be if every number is negative?"],
      idea: "Kadane's algorithm. A run with a negative total only drags down what follows, so drop it. Start both variables at a[0], not 0, or an all-negative array gives the wrong answer.", cost: "O(n)",
      sol: `    int run = a[0], best = a[0];
    for (int i = 1; i < n; i++) {
        run = run > 0 ? run + a[i] : a[i];
        if (run > best)
            best = run;
    }
    printf("%d", best);` },
    { topic: "arrays", level: 3, io: ARR(`\n    int target;\n    scanf("%d", &target);`, "The last number is the target. No number is negative."), old: "subarray-with-sum.c", out: "The first matching run, or -1 if there is none.", tests: [["5\n1 2 3 7 5\n12", "2 3 7"], ["3\n1 2 3\n6", "1 2 3"], "3\n5 1 2\n9", "7\n11 1 2 2 3 7 5\n12", "4\n1 4 20 3\n20"],
      hints: ["Keep a window with two ends. Grow it on the right.", "When the sum is too big, shrink it from the left."],
      idea: "No number is negative, so growing the window can only raise the sum and shrinking it can only lower it. Each end moves forward at most n times.", cost: "O(n)",
      note: "The 2025 sheet gives [5, 7] for the first example. Those two numbers are not in that order in the array (it ends 7, 5), and 2, 3, 7 adds up to 12 earlier. This page asks for the first run from the left.",
      sol: `    int start = 0, sum = 0;
    for (int end = 0; end < n; end++) {
        sum += a[end];
        while (sum > target && start < end)
            sum -= a[start++];
        if (sum == target) {
            for (int i = start; i <= end; i++)
                printf("%d ", a[i]);
            return 0;
        }
    }
    printf("-1");` },
  ],
};

export function program(q, body) {
  const inc = ["#include <stdio.h>", q.inc].filter(Boolean).join("\n");
  return `${inc}\n\n${q.top && body != null ? q.top + "\n\n" : ""}int main() {\n${q.io.read ? q.io.read + "\n\n" : ""}${body ?? "    // your code goes here\n"}\n    return 0;\n}\n`;
}
