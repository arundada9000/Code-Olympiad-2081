#include <stdio.h>
#include <string.h>
#include <ctype.h>
#include <math.h>
#include <stdbool.h>
long fib(int n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
static int calls;
bool even(int n);
bool odd(int n) { calls++; return n == 0 ? false : even(n - 1); }
bool even(int n) { calls++; return n == 0 ? true : odd(n - 1); }
int main(void) {
  int a, b, c; printf("%d ", scanf("%d %d %d", &a, &b, &c)); printf("%d\n", a + b + c);
  printf("%ld %d %d\n", fib(20), even(10), calls);
  printf("%.4f %.4f %.0f %d\n", sqrt(2), pow(2, 0.5), floor(-2.5), (int)round(2.5));
  char s[] = "Hello World"; for (int i = 0; s[i]; i++) s[i] = isupper(s[i]) ? tolower(s[i]) : toupper(s[i]); puts(s);
  printf("%d %d %d\n", (int)strlen(s), strcmp("abc", "abd") < 0, strstr(s, "WOR") != NULL);
  int n = 5; int v[n]; for (int i = 0; i < n; i++) v[i] = i * i; printf("%d %d\n", v[4], (int)(sizeof v / sizeof v[0]));
  char o[40]; sprintf(o, "%02d:%02d", 7, 5); printf("%s\n", o); int h, m; sscanf(o, "%d:%d", &h, &m); printf("%d\n", h * 60 + m);
  for (int i = 1; i <= 4; i++) { for (int j = i; j < 4; j++) printf(" "); for (int j = 0; j < 2 * i - 1; j++) printf("*"); printf("\n"); }
  printf("%d\n", getchar()); printf("%d %d\n", getchar(), scanf("%d", &a));
  return 0;
}
