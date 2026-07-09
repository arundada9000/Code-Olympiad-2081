// Worked answers for the written round. The originals are scanned handwriting, so these were
// written fresh and checked by hand or by program. `marks` is what an examiner looks for.
const alg = (s) => `<pre class="algo">${s.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`;
const grid = (rows, head) => `<div class="tscroll"><table class="grid">${head ? `<thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead>` : ""}<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
export const answers = {
  "a-1": { html: `${alg(`DEQUEUE(Q)
1. If FRONT = -1 or FRONT > REAR
       print "Queue underflow" and stop
2. ITEM = Q[FRONT]
3. If FRONT = REAR          (only one item was left)
       FRONT = -1, REAR = -1
   Else
       FRONT = FRONT + 1
4. Return ITEM`)}<p>A queue gives back items in the order they arrived, so deletion always happens at the front.</p>`, marks: ["Checks for an empty queue first", "Removes from the front, not the rear", "Resets both ends when the last item leaves"] },
  "a-2": { html: `<p><b>Base step.</b> For n = 1 the left side is 1 and the right side is 1² = 1. They agree.</p><p><b>Assume</b> it holds for n = k: 1 + 3 + … + (2k − 1) = k².</p><p><b>Show it for k + 1.</b> The next odd number is 2(k + 1) − 1 = 2k + 1. Add it to both sides:</p><p class="eq">1 + 3 + … + (2k − 1) + (2k + 1) = k² + 2k + 1 = (k + 1)²</p><p>That is the same formula with k + 1 in place of k. So it is true for every n ≥ 1.</p>`, marks: ["Base case shown with n = 1", "Assumption stated for n = k", "k² + 2k + 1 turned into (k + 1)²", "A closing sentence"] },
  "a-3": { html: `<p>Pair up the numbers that add to 16:</p><p class="eq">{1, 15} &nbsp; {3, 13} &nbsp; {5, 11} &nbsp; {7, 9}</p><p>These 4 pairs are the pigeonholes, and every number in the set belongs to exactly one. You could pick 4 numbers, one from each pair, and still have no sum of 16. The 5th number must land in a pair that is already used.</p><p><b>Answer: 5 numbers.</b></p>`, marks: ["Lists the four pairs", "Says 4 can fail", "Concludes 4 + 1 = 5"] },
  "a-4": { same: "final-2" },
  "a-5": { html: `<p>Each pass takes the next number and slides it left into the sorted part. The sorted part is in bold.</p>${grid([["Start", "<b>4</b> 3 1 10 2 16 8"], ["Insert 3", "<b>3 4</b> 1 10 2 16 8"], ["Insert 1", "<b>1 3 4</b> 10 2 16 8"], ["Insert 10", "<b>1 3 4 10</b> 2 16 8"], ["Insert 2", "<b>1 2 3 4 10</b> 16 8"], ["Insert 16", "<b>1 2 3 4 10 16</b> 8"], ["Insert 8", "<b>1 2 3 4 8 10 16</b>"]], ["Pass", "Array"])}`, marks: ["Six passes for seven numbers", "10 and 16 stay where they are", "Final order 1 2 3 4 8 10 16"], trace: `#include <stdio.h>

int main() {
    int a[] = {4, 3, 1, 10, 2, 16, 8};
    int n = 7;
    for (int i = 1; i < n; i++) {
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
    }
    for (int i = 0; i < n; i++)
        printf("%d ", a[i]);
    return 0;
}
` },
  "a-6": { html: `<p>There are 10 + 25 = 35 tickets and 10 of them win.</p><p class="eq">P(prize) = 10 / 35 = 2 / 7 ≈ 0.286</p>`, marks: ["Total of 35", "10/35 reduced to 2/7"] },
  "a-7": { html: `<p class="eq">A × B = {(1,3), (1,4), (1,5), (2,3), (2,4), (2,5)}</p><p class="eq">B × A = {(3,1), (3,2), (4,1), (4,2), (5,1), (5,2)}</p><p>Both have 2 × 3 = 6 pairs, but they are not equal, because the order inside a pair matters.</p>`, marks: ["Six pairs in each", "Pairs written in the right order"] },
  "a-8": { html: `<p>Put a 1 where an arrow goes from the row's vertex to the column's vertex.</p>${grid([["<b>X</b>", 0, 0, 0, 1], ["<b>Y</b>", 1, 0, 1, 1], ["<b>Z</b>", 1, 0, 0, 1], ["<b>W</b>", 1, 0, 1, 0]], ["", "X", "Y", "Z", "W"])}<p>The Y column is all zeros because no arrow points at Y. The eight 1s match the eight arrows in the figure.</p>`, marks: ["Rows are where arrows start", "Vertex order X, Y, Z, W", "Eight ones in total"], fig: "digraph" },
  "b-1": { html: `${alg(`PUSH(STACK, TOP, MAX, ITEM)
1. If TOP = MAX - 1
       print "Stack overflow" and stop
2. TOP = TOP + 1
3. STACK[TOP] = ITEM
4. Stop`)}<p>TOP starts at −1 for an empty stack. It moves up before the item is stored.</p>`, marks: ["Overflow check first", "TOP goes up before storing"] },
  "b-2": { html: `<p>Each term is 2 more than the one before. Substitute backwards:</p><p class="eq">aₙ = aₙ₋₁ + 2 = aₙ₋₂ + 2·2 = … = a₁ + (n − 1)·2</p><p class="eq">aₙ = 3 + 2(n − 1) = 2n + 1</p><p>Check: a₁ = 3, a₂ = 5, a₃ = 7.</p>`, marks: ["Shows the substitution", "Uses a₁ = 3", "aₙ = 2n + 1"] },
  "b-3": { html: `<p>Row 6 of Pascal's triangle gives the coefficients. Each number is the sum of the two above it.</p>${alg(`          1
         1 1
        1 2 1
       1 3 3 1
      1 4 6 4 1
    1 5 10 10 5 1
   1 6 15 20 15 6 1`)}<p class="eq">(1 + y)⁶ = 1 + 6y + 15y² + 20y³ + 15y⁴ + 6y⁵ + y⁶</p><p>Put y = 1 to check: the coefficients add up to 2⁶ = 64.</p>`, marks: ["Triangle drawn down to row 6", "Seven terms", "Powers of y from 0 to 6"] },
  "b-4": { html: `<ol><li>List all the edges and sort them by weight, smallest first.</li><li>Start with no edges. Every vertex is its own tree.</li><li>Take the smallest edge not yet looked at.</li><li>If it joins two different trees, keep it. If it would make a cycle, throw it away.</li><li>Repeat until V − 1 edges are kept. They form the minimum spanning tree.</li></ol><p>The sheet spells it Krushkal. The name is Kruskal, after Joseph Kruskal.</p>`, marks: ["Edges sorted by weight", "Rejects edges that make a cycle", "Stops at V − 1 edges"] },
  "b-5": { html: `<p>Smaller goes left, larger goes right. Add the numbers in the order given: 25, 19, 21, 12, 18, 11, 9, 30.</p>${alg(`              25
            /    \\
          19      30
         /  \\
       12    21
      /  \\
    11    18
   /
  9`)}<p>To check, read it in order (left, node, right): 9 11 12 18 19 21 25 30. A correct BST always comes out sorted.</p>`, marks: ["25 is the root", "18 sits to the right of 12", "In-order reading is sorted"] },
  "b-6": { html: `<p><b>i) Order matters</b> (permutation)</p><p class="eq">P(4, 2) = 4! / 2! = 12</p><p><b>ii) Order doesn't matter</b> (combination)</p><p class="eq">C(4, 2) = 4! / (2! · 2!) = 6</p><p>The second is half the first, because ab and ba count as one choice.</p>`, marks: ["P(4,2) = 12", "C(4,2) = 6", "Right formula for each"] },
  "b-7": { html: `<p>Divide, then divide the old divisor by the remainder, until the remainder is 0.</p><p class="eq">28 = 20 × 1 + 8<br>20 = 8 × 2 + 4<br>8 = 4 × 2 + 0</p><p>The last remainder that isn't zero is the answer. <b>GCD(20, 28) = 4.</b></p>`, marks: ["Three division lines", "GCD is 4"], trace: `#include <stdio.h>

int main() {
    int a = 28, b = 20;
    while (b != 0) {
        int r = a % b;
        a = b;
        b = r;
    }
    printf("GCD = %d", a);
    return 0;
}
` },
  "b-8": { html: `<p>Each row settles the nearest vertex not settled yet, then improves its neighbours.</p>${grid([["a", 0, "1 (a)", "4 (a)", "∞", "∞", "∞"], ["b", 0, 1, "3 (b)", "10 (b)", "∞", "∞"], ["c", 0, 1, 3, "9 (c)", "8 (c)", "∞"], ["e", 0, 1, 3, "9 (c)", 8, "10 (e)"], ["d", 0, 1, 3, 9, 8, "10 (e)"], ["z", 0, 1, 3, 9, 8, 10]], ["Settled", "a", "b", "c", "d", "e", "z"])}<p class="eq">a → b → c → e → z = 1 + 2 + 5 + 2 = 10</p><p>Going straight from a to c costs 4, but through b it costs only 3. That is the step people miss.</p>`, marks: ["Table of distances", "c improved from 4 to 3", "Path a-b-c-e-z", "Length 10"], fig: "weighted" },
  "final-1": { html: `<p>This uses the last element as the pivot (Lomuto's method). Everything ≤ the pivot moves to its left. The pivot that lands in place is in bold.</p>${grid([["Start", "5 3 2 6 4 1 3 7", "pivot 7"], ["1", "5 3 2 6 4 1 3 <b>7</b>", "7 is already last"], ["2", "3 2 1 <b>3</b> 4 5 6 7", "pivot 3"], ["3", "<b>1</b> 2 3 3 4 5 6 7", "left part, pivot 1"], ["4", "1 2 <b>3</b> 3 4 5 6 7", "pivot 3"], ["5", "1 2 3 3 4 5 <b>6</b> 7", "right part, pivot 6"], ["6", "1 2 3 3 4 <b>5</b> 6 7", "pivot 5"], ["Done", "1 2 3 3 4 5 6 7", ""]], ["Step", "Array", "What happened"])}<p>Your steps will differ if you choose the first element as the pivot. Say which one you use before you start.</p>`, marks: ["Says which element is the pivot", "Each pivot ends in its final place", "Sorted result 1 2 3 3 4 5 6 7"], trace: `#include <stdio.h>

int a[] = {5, 3, 2, 6, 4, 1, 3, 7};

void swap(int i, int j) {
    int t = a[i];
    a[i] = a[j];
    a[j] = t;
}

void quick(int lo, int hi) {
    if (lo >= hi)
        return;
    int pivot = a[hi], k = lo;
    for (int i = lo; i < hi; i++)
        if (a[i] <= pivot)
            swap(i, k++);
    swap(k, hi);
    quick(lo, k - 1);
    quick(k + 1, hi);
}

int main() {
    quick(0, 7);
    for (int i = 0; i < 8; i++)
        printf("%d ", a[i]);
    return 0;
}
` },
  "final-2": { html: `${alg(`BINARY-SEARCH(A, N, KEY)        A must be sorted
1. LOW = 0, HIGH = N - 1
2. While LOW <= HIGH
       MID = LOW + (HIGH - LOW) / 2
       If A[MID] = KEY    return MID
       If A[MID] < KEY    LOW = MID + 1
       Else               HIGH = MID - 1
3. Return -1                     KEY is not in the list`)}<p>Each step throws away half of what is left, so a million items need at most 20 steps. That is O(log n).</p>`, marks: ["Says the list must be sorted", "Loop runs while LOW ≤ HIGH", "Moves past MID with + 1 and − 1", "Handles not found"] },
  "final-3": { html: `${alg(`MERGE-SORT(A, LEFT, RIGHT)
    If LEFT >= RIGHT  return
    MID = (LEFT + RIGHT) / 2
    MERGE-SORT(A, LEFT, MID)
    MERGE-SORT(A, MID + 1, RIGHT)
    MERGE(A, LEFT, MID, RIGHT)

MERGE(A, LEFT, MID, RIGHT)
    I = LEFT, J = MID + 1, K = 0
    While I <= MID and J <= RIGHT
        If A[I] <= A[J]   TEMP[K] = A[I], I = I + 1
        Else              TEMP[K] = A[J], J = J + 1
        K = K + 1
    Copy whatever is left of the first half into TEMP
    Copy whatever is left of the second half into TEMP
    Copy TEMP back into A, starting at LEFT`)}<p>Split until each piece has one item, then merge sorted pieces. O(n log n) every time.</p>`, marks: ["Stops at one element", "Two recursive calls, then merge", "Leftover items copied", "Copies back into A"] },
  "final-4": { html: `<p>Use the head of the list as the top of the stack. Both operations then work without walking the list.</p>${alg(`PUSH(TOP, ITEM)
    NEW = allocate a node
    If NEW = NULL   print "Overflow" and stop
    NEW.DATA = ITEM
    NEW.NEXT = TOP
    TOP = NEW

POP(TOP)
    If TOP = NULL   print "Underflow" and stop
    TEMP = TOP
    ITEM = TOP.DATA
    TOP = TOP.NEXT
    free TEMP
    Return ITEM`)}`, marks: ["Inserts and deletes at the head", "NEW.NEXT is set before TOP moves", "Underflow check in POP", "Frees the removed node"] },
  "final-5": { html: `<p>The general term of (2x + 3y)⁷ is</p><p class="eq">C(7, r) · (2x)⁷⁻ʳ · (3y)ʳ</p><p>For x⁴y³, take r = 3:</p><p class="eq">C(7, 3) · 2⁴ · 3³ = 35 × 16 × 27 = 15120</p>`, marks: ["Picks r = 3", "Raises 2 and 3 to their powers too", "15120"] },
};
