#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int main() {
    srand(time(NULL));
    int secret = rand() % 100 + 1, guess, tries = 0;

    printf("I picked a number from 1 to 100.\n");
    do {
        printf("Your guess: ");
        if (scanf("%d", &guess) != 1)
            return 1;
        tries++;
        if (guess < secret)
            printf("Higher.\n");
        else if (guess > secret)
            printf("Lower.\n");
    } while (guess != secret);

    printf("Right, in %d. Binary search never needs more than 7.\n", tries);
    return 0;
}
