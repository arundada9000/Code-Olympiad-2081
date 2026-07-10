// The page you asked for was on the other end of this.
#include <graphics.h>
#include <stdlib.h>
#include <dos.h>

void plug(int x, int y, int side) {
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    bar(x - 34, y - 26, x + 34, y + 26);
    setfillstyle(SOLID_FILL, DARKGRAY);
    for (int i = -1; i < 2; i++)
        bar(x - side * 20 + i * 8 - 2, y - 18, x - side * 20 + i * 8 + 1, y + 18);
    setfillstyle(SOLID_FILL, YELLOW);
    if (side > 0) {
        bar(x + 34, y - 15, x + 62, y - 8);
        bar(x + 34, y + 8, x + 62, y + 15);
    } else {
        setfillstyle(SOLID_FILL, BLACK);
        bar(x - 34, y - 16, x - 12, y - 7);
        bar(x - 34, y + 7, x - 12, y + 16);
    }
}

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    setfillstyle(SOLID_FILL, BLUE);
    bar(0, 0, 639, 479);

    setcolor(BLACK);
    setfillstyle(SOLID_FILL, BLACK);
    for (int i = -4; i < 5; i++) {          // one cable from each side
        for (int x = 0; x < 200; x++)
            putpixel(x, 240 + i + (200 - x) * (200 - x) / 400 * (x % 200 < 200), BLACK);
        for (int x = 440; x < 640; x++)
            putpixel(x, 240 + i - (x - 440) * (x - 440) / 400, BLACK);
    }
    plug(232, 240, 1);
    plug(408, 240, -1);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 9);
    setcolor(WHITE);
    outtextxy(216, 70, "404");
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    setcolor(LIGHTCYAN);
    outtextxy(176, 400, "undefined symbol");

    for (;;) {                              // it sparks now and then
        for (int k = 0; k < 9; k++) {
            setcolor(k % 2 ? YELLOW : WHITE);
            int x = 300, y = 240;
            int px[6], py[6];
            for (int i = 0; i < 6; i++) {
                px[i] = x; py[i] = y;
                int nx = x + 13, ny = 240 + rand() % 50 - 25;
                line(x, y, nx, ny);
                x = nx; y = ny;
            }
            delay(50);
            setfillstyle(SOLID_FILL, BLUE);
            bar(297, 210, 373, 270);
            delay(40);
        }
        delay(900 + rand() % 1500);
    }
    return 0;
}
