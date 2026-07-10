// The computer lab at Bhairahawa Multiple Campus, a few minutes before the bell.
#include <graphics.h>
#include <math.h>
#include <dos.h>

void window(int x, int y) {
    setfillstyle(SOLID_FILL, LIGHTBLUE);
    bar(x, y, x + 180, y + 120);
    setfillstyle(SOLID_FILL, YELLOW);
    setcolor(YELLOW);
    fillellipse(x + 128, y + 40, 15, 15);
    int far[] = {x, y + 90, x + 30, y + 45, x + 52, y + 68, x + 84, y + 26, x + 120, y + 74, x + 148, y + 48, x + 180, y + 84, x + 180, y + 120, x, y + 120};
    setcolor(WHITE);
    setfillstyle(SOLID_FILL, WHITE);
    fillpoly(9, far);
    int hill[] = {x, y + 100, x + 46, y + 78, x + 98, y + 100, x + 140, y + 82, x + 180, y + 98, x + 180, y + 120, x, y + 120};
    setcolor(GREEN);
    setfillstyle(SOLID_FILL, GREEN);
    fillpoly(7, hill);
    setcolor(BROWN);
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    rectangle(x, y, x + 180, y + 120);
    line(x + 90, y, x + 90, y + 120);
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
}

void computer(int x, int y) {
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    bar(x, y, x + 150, y + 112);            // case
    bar(x + 50, y + 112, x + 100, y + 124); // neck
    setfillstyle(SOLID_FILL, BLUE);
    bar(x + 12, y + 11, x + 138, y + 92);   // blue editor
    setfillstyle(SOLID_FILL, WHITE);
    bar(x + 12, y + 11, x + 138, y + 17);   // menu bar
    setfillstyle(SOLID_FILL, GREEN);
    bar(x + 130, y + 99, x + 138, y + 103); // power light
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(x + 2, y + 126, x + 148, y + 138);  // keyboard
    for (int i = 0; i < 17; i++) {
        setfillstyle(SOLID_FILL, LIGHTGRAY);
        bar(x + 6 + i * 8, y + 128, x + 11 + i * 8, y + 131);
        bar(x + 6 + i * 8, y + 133, x + 11 + i * 8, y + 136);
    }
}

void fan(int x, int y, float turn) {
    setfillstyle(SOLID_FILL, CYAN);
    bar(x - 96, y - 20, x + 96, y + 20);
    setfillstyle(SOLID_FILL, BROWN);
    setcolor(BROWN);
    for (int i = 0; i < 3; i++) {
        float a = turn + i * 2.0944;
        int ex = x + 88 * cos(a), ey = y + 15 * sin(a);
        int blade[] = {x, y - 3, ex, ey - 4, ex, ey + 4, x, y + 3};
        fillpoly(4, blade);
    }
    setfillstyle(SOLID_FILL, WHITE);
    setcolor(WHITE);
    fillellipse(x, y, 12, 7);
}

void clockface(int x, int y, int second) {
    setcolor(DARKGRAY);
    setfillstyle(SOLID_FILL, WHITE);
    fillellipse(x, y, 32, 32);
    circle(x, y, 31);
    for (int i = 0; i < 12; i++)
        line(x + 25 * cos(i * 0.5236), y + 25 * sin(i * 0.5236), x + 29 * cos(i * 0.5236), y + 29 * sin(i * 0.5236));
    setcolor(BLACK);
    line(x, y, x + 15, y + 6);      // almost four
    line(x, y, x - 3, y - 24);
    setcolor(RED);
    line(x, y, x + 25 * sin(second * 0.10472), y - 25 * cos(second * 0.10472));
}

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");

    setfillstyle(SOLID_FILL, CYAN);
    bar(0, 0, 639, 330);
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    bar(0, 322, 639, 479);
    setcolor(WHITE);
    for (int i = -6; i < 15; i++)
        line(320 + (i - 4) * 46, 330, 320 + (i - 4) * 110, 479);
    delay(120);

    window(50, 88);
    delay(120);

    setfillstyle(SOLID_FILL, WHITE);
    bar(276, 96, 498, 196);
    setcolor(BLUE);
    rectangle(276, 96, 498, 196);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 3);
    outtextxy(292, 110, "CODE");
    outtextxy(292, 138, "OLYMPIAD");
    setcolor(RED);
    outtextxy(292, 166, "2081");
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 1);
    setcolor(DARKGRAY);
    outtextxy(404, 168, "10 AM");
    outtextxy(404, 180, "to 4 PM");
    delay(120);

    setcolor(DARKGRAY);
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(317, 0, 322, 34);

    for (int i = 0; i < 3; i++) {
        computer(56 + i * 190, 232);
        delay(140);
    }
    setfillstyle(SOLID_FILL, BROWN);
    bar(20, 372, 620, 392);                 // one long desk
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(40, 392, 54, 479);
    bar(586, 392, 600, 479);

    for (int i = 0; i < 3; i++) {           // stools
        int x = 131 + i * 190;
        setfillstyle(SOLID_FILL, RED);
        setcolor(RED);
        fillellipse(x, 424, 40, 9);
        setcolor(DARKGRAY);
        line(x - 24, 432, x - 32, 479);
        line(x + 24, 432, x + 32, 479);
        line(x, 433, x, 479);
    }

    int column[3] = {0, 0, 0}, row[3] = {0, 0, 0};
    for (int t = 0; ; t++) {
        fan(320, 46, t * 0.32);
        clockface(566, 132, t / 12);
        int who = (t * 7 + t / 5) % 3;      // somebody types a letter
        int x = 70 + who * 190 + 6 * (row[who] % 3), y = 254 + row[who] * 7;
        setfillstyle(SOLID_FILL, (row[who] + who) % 4 ? YELLOW : LIGHTGREEN);
        if ((column[who] * 5 + row[who]) % 7)
            bar(x + column[who] * 4, y, x + column[who] * 4 + 2, y + 2);
        if (++column[who] > 9 + (row[who] * 5 + who) % 16) {
            column[who] = 0;
            if (++row[who] > 9) {
                row[who] = 0;
                setfillstyle(SOLID_FILL, BLUE);
                bar(68 + who * 190, 250, 194 + who * 190, 324);
            }
        }
        delay(70);
    }
    return 0;
}
