// A wall calendar that loses a page every day. Tap to tear one off.
#include <graphics.h>
#include <conio.h>
#include <stdio.h>
#include <dos.h>

void wall() {
    setfillstyle(SOLID_FILL, CYAN);
    bar(0, 0, 639, 479);
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(178, 78, 478, 428);
}
void page(int day, int dy) {
    char s[4];
    setfillstyle(SOLID_FILL, WHITE);
    bar(166, 66 + dy, 466, 416 + dy);
    setfillstyle(SOLID_FILL, RED);
    bar(166, 66 + dy, 466, 132 + dy);
    setcolor(WHITE);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 4);
    outtextxy(244, 86 + dy, "MAGH");
    sprintf(s, "%d", day);
    setcolor(BLACK);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 20);
    outtextxy(day > 9 ? 158 : 238, 180 + dy, s);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    setcolor(DARKGRAY);
    outtextxy(188, 372 + dy, day == 3 ? "contest day" : "one question");
}
void rings() {
    setcolor(BLACK);
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    arc(226, 66, 0, 180, 14);
    arc(406, 66, 0, 180, 14);
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
}
int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    for (int day = 1; ; day = day % 9 + 1) {
        wall();
        page(day, 0);
        rings();
        for (int i = 0; i < (day == 3 ? 50 : 26) && !kbhit(); i++)
            delay(60);
        if (kbhit()) getch();
        for (int dy = 6; dy < 430; dy += dy / 2 + 4) {  // it falls faster as it goes
            wall();
            page(day % 9 + 1, 0);
            page(day, dy);
            rings();
            delay(45);
        }
    }
    return 0;
}
