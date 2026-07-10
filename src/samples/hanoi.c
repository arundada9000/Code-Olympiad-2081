#include <stdio.h>

int moves = 0;

void hanoi(int n, char from, char to, char spare) {
    if (n == 0)
        return;
    hanoi(n - 1, from, spare, to);
    printf("disk %d: %c to %c\n", n, from, to);
    moves++;
    hanoi(n - 1, spare, to, from);
}

int main() {
    hanoi(3, 'A', 'C', 'B');
    printf("%d moves\n", moves);
    return 0;
}
