#include <stdio.h>

// Press Step and keep an eye on a, b and the two pointers in Watch.
void swap(int *p, int *q) {
    int keep = *p;
    *p = *q;
    *q = keep;
}

int main() {
    int a = 20, b = 81;
    int marks[4] = {12, 7, 19, 4};
    int *at = marks;

    swap(&a, &b);
    printf("a = %d, b = %d\n", a, b);

    while (at < marks + 4) {
        *at = *at + 1;
        at++;
    }
    printf("%d %d %d %d\n", marks[0], marks[1], marks[2], marks[3]);
    return 0;
}
