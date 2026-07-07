#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define MAX(a,b) ((a)>(b)?(a):(b))
#define N 4
typedef struct Node { int data; struct Node *next; } Node;
typedef struct { char name[12]; int marks[3]; double avg; } Student;
enum color { RED1, GREEN1 = 5, BLUE1 };
int cmp(const void *a, const void *b) { return *(int *)b - *(int *)a; }
int add(int a, int b) { return a + b; }
int mul(int a, int b) { return a * b; }
int apply(int (*f)(int, int), int a, int b) { return f(a, b); }
Node *push(Node *h, int v) { Node *n = malloc(sizeof(Node)); n->data = v; n->next = h; return n; }
Student make(const char *n, int a) { Student s = {"", {a, a + 1, a + 2}, 0}; strcpy(s.name, n); s.avg = (s.marks[0] + s.marks[1] + s.marks[2]) / 3.0; return s; }
void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; }
int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};
const char *days[] = {"Sun", "Mon", "Tue"};
int main() {
  Node *h = NULL; int i;
  for (i = 0; i < 5; i++) h = push(h, i * i);
  for (Node *p = h; p; p = p->next) printf("%d%s", p->data, p->next ? "->" : "\n");
  int a[] = {3, 1, 4, 1, 5, 9, 2, 6};
  qsort(a, 8, sizeof(int), cmp);
  for (i = 0; i < 8; ++i) printf("%d ", a[i]);
  printf("\n%d %d\n", apply(add, 3, 4), apply(mul, 3, 4));
  int (*ops[2])(int, int) = {add, mul};
  printf("%d %d\n", ops[0](2, 5), (*ops[1])(2, 5));
  Student s = make("Sita", 70), t = s; t.marks[1] = 99;
  printf("%s %d %d %.2f %d\n", s.name, s.marks[1], t.marks[1], t.avg, (int)sizeof(Student));
  Student *q = &t; q->marks[2]++; printf("%d\n", t.marks[2]);
  printf("%d %d %d\n", RED1, GREEN1, BLUE1);
  int x = 7, y = 9; swap(&x, &y); printf("%d %d %d\n", x, y, MAX(x, y));
  for (i = 0; i < 2; i++) { for (int j = 0; j < 3; j++) printf("%3d", grid[i][j]); printf("\n"); }
  printf("%s %c %s\n", days[1], *days[2], days[2] + 1);
  char buf[50] = "a,b;c"; for (char *k = strtok(buf, ",;"); k; k = strtok(NULL, ",;")) printf("[%s]", k);
  printf("\n%5d|%-5d|%05d|%+d|%x|%X|%o|%c|%%|%8.3f|%-8.2f|%e|%g|%g\n", 42, 42, 42, 42, 255, 255, 8, 'z', 3.14159, 2.5, 12345.678, 0.0001, 1e10);
  unsigned int u = 0; u--; printf("%u %d\n", u, u > 0);
  long long f = 1; for (i = 1; i <= 20; i++) f *= i; printf("%lld\n", f);
  unsigned long long uu = 18446744073709551615ULL; printf("%llu\n", uu);
  printf("%d %d %d %d\n", -7 / 2, -7 % 2, -7 >> 1, 1 << 10);
  char c = 200; unsigned char d = 200; printf("%d %d\n", c, d);
  int big = 2147483647; big++; printf("%d\n", big);
  float fl = 0.1f; double db = 0.1; printf("%d %.10f %.10f\n", fl == db, fl, db);
  int m[3][3] = {1, 2, 3, 4, 5}; printf("%d %d %d\n", m[1][1], m[1][2], (int)(sizeof(m) / sizeof(m[0])));
  do { i--; if (i == 15) continue; if (i == 12) break; } while (i > 0); printf("%d\n", i);
  switch (i) { case 11: printf("eleven "); case 12: { int z = 4; printf("twelve %d ", z); } default: printf("more\n"); }
  printf("%d %s\n", !5, 3 > 2 && 2 > 1 ? "yes" : "no");
  int *v = calloc(N, sizeof *v); v[2] = 5; v = realloc(v, 8 * sizeof(int)); printf("%d %d\n", v[2], v[0]); free(v);
  printf("%d %d\n", (int)(&a[5] - &a[2]), *(a + 3)); printf("%.3s|%10s|%-6s|\n", "abcdef", "hi", "yo");
  union { int i; char b[4]; } un; un.i = 0x41424344; printf("%c\n", un.b[0]);
  x = 5; x += 3, x *= 2; printf("%d %d\n", x, (1, 2, 3)); x ^= 3; x <<= 2; x |= 1; printf("%d %d\n", x, ~x);
  return 0;
}
