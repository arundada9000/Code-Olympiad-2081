// A stick of memory filling up, one byte at a time.
#include <graphics.h>
#include <stdlib.h>
#include <stdio.h>
#include <dos.h>

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    srand(2081);
    setfillstyle(SOLID_FILL, BLACK);
    bar(0, 0, 639, 479);
    setfillstyle(SOLID_FILL, GREEN);
    bar(30, 110, 610, 380);
    setfillstyle(SOLID_FILL, BROWN);
    for (int x = 44; x < 600; x += 14)
        bar(x, 358, x + 8, 380);
    setfillstyle(SOLID_FILL, BLACK);
    bar(312, 362, 326, 380);
    for (;;) {
        for (int c = 0; c < 8; c++) {
            setfillstyle(SOLID_FILL, DARKGRAY);
            bar(50 + c * 69, 140, 106 + c * 69, 330);
        }
        for (int n = 0; n < 256; n++) {
            int c = n % 8, r = n / 8;
            int ok = rand() % 9;
            setfillstyle(SOLID_FILL, ok ? LIGHTGREEN : LIGHTRED);
            bar(56 + c * 69 + (r % 4) * 12, 148 + r / 4 * 22, 63 + c * 69 + (r % 4) * 12, 162 + r / 4 * 22);
            if (n % 8 == 7) {
                char s[12];
                setfillstyle(SOLID_FILL, BLACK);
                bar(0, 410, 639, 450);
                sprintf(s, "0x%02X", n);
                setcolor(YELLOW);
                settextstyle(DEFAULT_FONT, HORIZ_DIR, 3);
                outtextxy(270, 416, s);
            }
            delay(26);
        }
        delay(2200);
    }
    return 0;
}
