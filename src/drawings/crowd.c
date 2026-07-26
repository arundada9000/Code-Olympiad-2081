// Seventeen people who ran a contest. Tap and they all jump.
#include <graphics.h>
#include <conio.h>
#include <math.h>
#include <dos.h>

int shirt[6] = {LIGHTRED, YELLOW, LIGHTGREEN, LIGHTCYAN, LIGHTMAGENTA, WHITE};
void person(int x, int y, int k, int up) {
    setfillstyle(SOLID_FILL, BROWN);
    bar(x - 9, y - 62, x + 9, y - 44);              // face
    setfillstyle(SOLID_FILL, BLACK);
    bar(x - 11, y - 68, x + 11, y - 58);            // hair
    if (k % 3 == 1) bar(x - 13, y - 66, x - 9, y - 40);
    setfillstyle(SOLID_FILL, shirt[k % 6]);
    bar(x - 13, y - 44, x + 13, y - 14);
    if (up > 6) { bar(x - 21, y - 72, x - 14, y - 38); bar(x + 14, y - 72, x + 21, y - 38); }
    else { bar(x - 20, y - 44, x - 14, y - 20); bar(x + 14, y - 44, x + 20, y - 20); }
    setfillstyle(SOLID_FILL, BLUE);
    bar(x - 11, y - 14, x - 2, y);
    bar(x + 2, y - 14, x + 11, y);
}
int main() {
    int gd = DETECT, gm, all = 0;
    initgraph(&gd, &gm, "");
    setfillstyle(SOLID_FILL, CYAN);
    bar(0, 0, 639, 479);
    setfillstyle(SOLID_FILL, BLUE);                 // the banner
    bar(70, 36, 570, 126);
    setcolor(WHITE);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 4);
    outtextxy(160, 50, "BMC IT CLUB");
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    setcolor(YELLOW);
    outtextxy(216, 98, "since 2080 BS");
    for (float t = 0; ; t += 0.35) {
        if (kbhit()) { getch(); all = 24; }
        setfillstyle(SOLID_FILL, CYAN);
        bar(0, 150, 639, 360);
        setfillstyle(SOLID_FILL, GREEN);
        bar(0, 360, 639, 479);
        for (int k = 0; k < 17; k++) {
            int back = k < 8;
            int x = back ? 82 + k * 68 : 48 + (k - 8) * 68, y = back ? 318 : 424;
            float w = all > 0 ? sin(t * 2.4) : sin(t - k * 0.55) - 0.55;    // a wave along the row
            int up = w > 0 ? w * (all > 0 ? 42 : 60) : 0;
            person(x, y - up, k, up);
        }
        if (all > 0) all--;
        delay(60);
    }
    return 0;
}
