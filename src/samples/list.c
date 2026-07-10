#include <stdio.h>
#include <stdlib.h>

// A stack made from a linked list, as asked in the final day's written round.
struct Node {
    int data;
    struct Node *next;
};

struct Node *top = NULL;

void push(int x) {
    struct Node *n = malloc(sizeof(struct Node));
    n->data = x;
    n->next = top;
    top = n;
}

int pop() {
    if (top == NULL) {
        printf("Stack is empty\n");
        return -1;
    }
    struct Node *old = top;
    int x = old->data;
    top = old->next;
    free(old);
    return x;
}

int main() {
    push(10);
    push(20);
    push(30);
    printf("%d ", pop());
    printf("%d ", pop());
    printf("%d\n", pop());
    pop();
    return 0;
}
