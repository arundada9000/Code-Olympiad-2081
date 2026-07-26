// A pen, five minutes, and an answer sheet.
#include <graphics.h>
#include <stdlib.h>
#include <math.h>
#include <dos.h>

char under[70000];
void pen(int x, int y) {
    int body[] = {x, y, x + 14, y - 26, x + 92, y - 120, x + 112, y - 104, x + 32, y - 12};
    setcolor(BLACK);
    setfillstyle(SOLID_FILL, LIGHTRED);
    fillpoly(5, body);
    int nib[] = {x, y, x + 14, y - 26, x + 32, y - 12};
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    fillpoly(3, nib);
}
int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    for (;;) {
        setfillstyle(SOLID_FILL, BROWN);
        bar(0, 0, 639, 479);
        setfillstyle(SOLID_FILL, BLACK);
        bar(92, 52, 492, 479);
        setfillstyle(SOLID_FILL, WHITE);
        bar(80, 40, 480, 479);
        setcolor(LIGHTCYAN);
        for (int y = 96; y < 479; y += 42)
            line(80, y, 480, y);
        setcolor(LIGHTRED);
        line(124, 40, 124, 479);
        for (int l = 0; l < 7; l++) {
            int y = 126 + l * 42, x = 140 + (l == 2 || l == 3 || l == 4) * 34, end = 330 + (l * 53) % 120;
            int a = x, b = y;
            while (x < end) {
                x += 3;
                int ny = y - 7 + sin(x * 0.42) * 7 + sin(x * 0.13 + l) * 4;
                if ((x + l * 11) % 62 < 9) { a = x; b = ny; continue; }   // a gap between words
                setcolor(BLUE);
                line(a, b, x, ny);
                line(a, b + 1, x, ny + 1);
                a = x; b = ny;
                int top = b - 124 < 0 ? 0 : b - 124;
                getimage(x, top, x + 116 > 639 ? 639 : x + 116, b + 2, under);
                pen(x, b);
                delay(16);
                putimage(x, top, under, COPY_PUT);
            }
            delay(150);
        }
        setcolor(GREEN);                            // the examiner
        setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
        for (int i = 0; i < 20; i++) { line(506 + i, 250 + i, 509 + i, 253 + i); delay(12); }
        for (int i = 0; i < 52; i += 2) { line(526 + i, 270 - i, 530 + i, 266 - i); delay(12); }
        setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
        delay(2400);
    }
    return 0;
}
