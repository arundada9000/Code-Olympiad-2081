// A keyboard that types for help. Tap to press a key.
#include <graphics.h>
#include <conio.h>
#include <string.h>
#include <dos.h>

char *row[3] = {"QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"};
void key(int x, int y, char c, int down) {
    char one[2] = {c, 0};
    setfillstyle(SOLID_FILL, BLACK);
    bar(x, y, x + 46, y + 50);
    setfillstyle(SOLID_FILL, down ? YELLOW : WHITE);
    bar(x, y + down * 6, x + 42, y + 42 + down * 4);
    setcolor(BLACK);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    outtextxy(x + 13, y + 13 + down * 6, one);
}
void press(char c, int down) {
    for (int r = 0; r < 3; r++)
        for (int i = 0; row[r][i]; i++)
            if (row[r][i] == c)
                key(56 + r * 26 + i * 53, 236 + r * 58, c, down);
}
int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    setfillstyle(SOLID_FILL, BLUE);
    bar(0, 0, 639, 479);
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    bar(34, 214, 606, 470);
    for (int r = 0; r < 3; r++)
        for (int i = 0; row[r][i]; i++)
            key(56 + r * 26 + i * 53, 236 + r * 58, row[r][i], 0);
    setfillstyle(SOLID_FILL, BLACK);
    bar(160, 412, 482, 456);
    setfillstyle(SOLID_FILL, WHITE);
    bar(160, 412, 478, 448);

    char *ask[4] = {"HOW DO I RUN IT", "PRESS F NINE", "WHERE IS MY CODE", "SAVED AS YOU TYPE"};
    for (int k = 0; ; k = (k + 1) % 4) {
        setfillstyle(SOLID_FILL, BLACK);
        bar(60, 60, 580, 170);
        setcolor(k % 2 ? LIGHTGREEN : WHITE);
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 3);
        outtextxy(76, 84, k % 2 ? "C:\\>" : "?");
        for (int i = 0; ask[k][i]; i++) {
            char one[2] = {ask[k][i], 0};
            press(ask[k][i], 1);
            setcolor(k % 2 ? LIGHTGREEN : WHITE);
            settextstyle(DEFAULT_FONT, HORIZ_DIR, 3);
            outtextxy(76 + i * 28, 124, one);
            delay(90);
            press(ask[k][i], 0);
            delay(50);
        }
        for (int i = 0; i < 24 && !kbhit(); i++)
            delay(60);
        if (kbhit()) getch();
    }
    return 0;
}
