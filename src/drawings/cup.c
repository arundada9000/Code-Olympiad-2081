// First prize. The confetti is rand().
#include <graphics.h>
#include <stdlib.h>
#include <dos.h>
#include <conio.h>
#define N 70

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    setfillstyle(SOLID_FILL, BLUE);
    bar(0, 0, 639, 479);

    int step[3][4] = {{230, 340, 410, 479}, {70, 380, 230, 479}, {410, 405, 570, 479}};
    int shade[3] = {WHITE, LIGHTGRAY, LIGHTGRAY};
    char *place[3] = {"1", "2", "3"};
    for (int i = 0; i < 3; i++) {
        setfillstyle(SOLID_FILL, shade[i]);
        bar(step[i][0], step[i][1], step[i][2], step[i][3]);
        setcolor(DARKGRAY);
        rectangle(step[i][0], step[i][1], step[i][2], step[i][3]);
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 5);
        setcolor(BLUE);
        outtextxy((step[i][0] + step[i][2]) / 2 - 18, step[i][1] + 22, place[i]);
        delay(160);
    }

    setcolor(YELLOW);                       // handles
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    ellipse(252, 160, 60, 300, 38, 42);
    ellipse(388, 160, 240, 120, 38, 42);
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
    setfillstyle(SOLID_FILL, YELLOW);       // bowl, stem, foot
    int bowl[] = {250, 100, 390, 100, 378, 190, 350, 236, 290, 236, 262, 190};
    fillpoly(6, bowl);
    fillellipse(320, 100, 70, 12);
    bar(308, 236, 332, 290);
    bar(280, 290, 360, 306);
    setfillstyle(SOLID_FILL, BROWN);
    bar(264, 306, 376, 340);
    setcolor(BROWN);
    fillellipse(320, 100, 60, 7);
    setcolor(WHITE);
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    line(272, 124, 280, 186);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    setcolor(BLUE);
    outtextxy(288, 152, "2081");
    delay(300);

    int x[N], y[N], c[N], under[N];
    for (int i = 0; i < N; i++) {
        x[i] = rand() % 640;
        y[i] = -(rand() % 480);
        c[i] = 9 + rand() % 7;
        under[i] = BLUE;
    }
    for (int boost = 0; ; boost = boost > 0 ? boost - 1 : 0) {
        if (kbhit()) {                      // tap for more
            getch();
            boost = 50;
        }
        for (int i = 0; i < N; i++) {
            if (y[i] >= 0) {
                setfillstyle(SOLID_FILL, under[i]);
                bar(x[i], y[i], x[i] + 4, y[i] + 4);
            }
            y[i] += 3 + i % 4 + boost / 6;
            if (y[i] > 474)
                y[i] = 0;
            if (y[i] >= 0) {                // fall only where the sky is empty
                int a = getpixel(x[i], y[i] + 4), b = getpixel(x[i] + 4, y[i] + 4), d = getpixel(x[i], y[i]), e = getpixel(x[i] + 4, y[i]);
                if (a != BLUE || b != BLUE || d != BLUE || e != BLUE) { y[i] = -40; continue; }
                setfillstyle(SOLID_FILL, c[i]);
                bar(x[i], y[i], x[i] + 4, y[i] + 4);
            }
        }
        delay(40);
    }
    return 0;
}
