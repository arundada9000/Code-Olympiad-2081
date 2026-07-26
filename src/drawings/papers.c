// Question papers, dealt onto a desk and stamped. Tap to deal faster.
#include <graphics.h>
#include <conio.h>
#include <dos.h>

int hurry = 0;
void wait(int ms) {
    if (kbhit()) { getch(); hurry = 12; }
    delay(hurry > 0 ? ms / 4 : ms);
}
void sheet(int x, int y, int lines) {
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(x + 8, y + 8, x + 168, y + 228);
    setfillstyle(SOLID_FILL, WHITE);
    bar(x, y, x + 160, y + 220);
    setfillstyle(SOLID_FILL, BLUE);
    bar(x + 14, y + 14, x + 146, y + 26);
    setcolor(LIGHTGRAY);
    for (int i = 0; i < lines; i++)
        line(x + 14, y + 46 + i * 14, x + 146 - (i * 37) % 60, y + 46 + i * 14);
}
void desk(int x1, int x2) {
    setfillstyle(SOLID_FILL, BROWN);
    bar(x1, 0, x2, 479);
    setcolor(BLACK);
    for (int y = 40; y < 480; y += 74)
        line(x1, y, x2, y);
}
int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    char *mark[3] = {"A", "B", "F"};
    int ink[3] = {RED, BLUE, GREEN};
    for (;;) {
        desk(0, 639);
        for (int k = 0; k < 3; k++) {
            int home = 40 + k * 196, y = 110;
            for (int drop = -240; drop < 0; drop += 48) {
                desk(home, home + 176);
                sheet(home, y + drop, 0);
                wait(40);
            }
            for (int l = 1; l <= 12; l++) {
                sheet(home, y, l);
                wait(30);
            }
        }
        for (int k = 0; k < 3; k++) {
            int cx = 120 + k * 196, cy = 250;
            for (int r = 70; r >= 42; r -= 7) {     // the stamp comes down
                sheet(40 + k * 196, 110, 12);
                setcolor(ink[k]);
                setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
                circle(cx, cy, r);
                circle(cx, cy, r - 8);
                wait(35);
            }
            settextstyle(DEFAULT_FONT, HORIZ_DIR, 5);
            outtextxy(cx - 18, cy - 18, mark[k]);
            setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
            wait(380);
            if (hurry > 0) hurry--;
        }
        wait(2600);
    }
    return 0;
}
