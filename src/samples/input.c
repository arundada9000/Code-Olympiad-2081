#include <stdio.h>

int main() {
    char name[40];
    int age;

    printf("What is your name? ");
    scanf("%39s", name);
    printf("How old are you? ");
    scanf("%d", &age);

    printf("Namaste %s. In 2081 years you will be %d.\n", name, age + 2081);
    return 0;
}
