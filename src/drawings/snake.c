// Snake. Arrow keys on a keyboard, swipe on a phone. Hitting a wall ends it.
#include <graphics.h>
#include <stdlib.h>
#include <stdio.h>
#include <conio.h>
#include <dos.h>
#define CELL 20
#define W 32
#define H 22
#define MAX 400

int sx[MAX], sy[MAX], len, fx, fy, score;

void box(int x, int y, int color) {
    setfillstyle(SOLID_FILL, color);
    bar(x * CELL + 1, y * CELL + 41, x * CELL + CELL - 2, y * CELL + CELL + 38);
}

void food() {
    int ok = 0;
    while (!ok) {
        fx = rand() % W;
        fy = rand() % H;
        ok = 1;
        for (int i = 0; i < len; i++)
            if (sx[i] == fx && sy[i] == fy)
                ok = 0;
    }
    box(fx, fy, LIGHTRED);
}

void showscore() {
    char text[40];
    sprintf(text, "SCORE %d", score);
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    bar(0, 0, 639, 39);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    setcolor(BLACK);
    outtextxy(12, 12, text);
}

int play() {
    int dx = 1, dy = 0;
    cleardevice();
    setfillstyle(SOLID_FILL, BLUE);
    bar(0, 40, 639, 479);
    len = 4;
    score = 0;
    for (int i = 0; i < len; i++) {
        sx[i] = 8 - i;
        sy[i] = 10;
        box(sx[i], sy[i], YELLOW);
    }
    showscore();
    food();
    for (;;) {
        while (kbhit()) {
            int k = getch();
            if (k == 0)
                k = getch();
            if (k == 72 && dy == 0) { dx = 0; dy = -1; }
            else if (k == 80 && dy == 0) { dx = 0; dy = 1; }
            else if (k == 75 && dx == 0) { dx = -1; dy = 0; }
            else if (k == 77 && dx == 0) { dx = 1; dy = 0; }
            else if (k == 27) return 0;
        }
        int nx = sx[0] + dx, ny = sy[0] + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H)
            return 1;
        for (int i = 0; i < len - 1; i++)
            if (sx[i] == nx && sy[i] == ny)
                return 1;
        int ate = nx == fx && ny == fy;
        if (ate && len < MAX)
            len++;
        else
            box(sx[len - 1], sy[len - 1], BLUE);
        for (int i = len - 1; i > 0; i--) {
            sx[i] = sx[i - 1];
            sy[i] = sy[i - 1];
        }
        sx[0] = nx;
        sy[0] = ny;
        box(nx, ny, YELLOW);
        if (ate) {
            score += 10;
            showscore();
            food();
            sound(880);
            delay(40);
            nosound();
        }
        delay(score > 200 ? 70 : 130 - score / 4);
    }
}

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    randomize();
    while (play()) {
        sound(160);
        delay(220);
        nosound();
        setcolor(WHITE);
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 4);
        outtextxy(178, 190, "GAME OVER");
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
        outtextxy(140, 250, "any key to try again");
        delay(400);
        while (kbhit())
            getch();
        getch();
    }
    closegraph();
    return 0;
}
