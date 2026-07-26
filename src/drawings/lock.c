// Your answers stay on this computer. Tap the lock.
#include <graphics.h>
#include <conio.h>
#include <dos.h>

void lock(int lift, int lit) {
    setfillstyle(SOLID_FILL, BLACK);
    bar(0, 0, 639, 479);
    setcolor(BLUE);
    for (int x = 0; x < 640; x += 32) line(x, 0, x, 479);
    for (int y = 0; y < 480; y += 32) line(0, y, 639, y);
    setfillstyle(SOLID_FILL, LIGHTGRAY);            // shackle
    bar(232, 130 - lift, 256, 250 - lift);
    bar(384, 130 - lift, 408, 250 - lift * (lift < 1));
    bar(232, 106 - lift, 408, 130 - lift);
    setfillstyle(SOLID_FILL, lit ? YELLOW : BROWN);
    bar(200, 220, 440, 410);
    setfillstyle(SOLID_FILL, BLACK);
    fillellipse(320, 292, 20, 20);
    bar(312, 300, 328, 356);
    setcolor(lit ? LIGHTGREEN : LIGHTRED);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    outtextxy(lit ? 232 : 264, 438, lit ? "stays here" : "open...");
}
int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    for (;;) {
        for (int l = 48; l > 0; l -= 12) { lock(l, 0); delay(60); }
        lock(0, 1);
        for (int i = 0; i < 60 && !kbhit(); i++) delay(70);
        if (kbhit()) getch();
        for (int l = 12; l <= 48; l += 12) { lock(l, 0); delay(60); }
        delay(700);
    }
    return 0;
}
