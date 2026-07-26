// Somebody building a page: header, headline, button, three cards.
#include <graphics.h>
#include <stdlib.h>
#include <dos.h>

void tip(int x, int y) {
    int p[] = {x, y, x, y + 26, x + 7, y + 20, x + 18, y + 20};
    setcolor(BLACK);
    setfillstyle(SOLID_FILL, WHITE);
    fillpoly(4, p);
}
int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    int box[7][5] = {{92, 104, 190, 120, LIGHTCYAN}, {410, 106, 548, 116, LIGHTGRAY}, {190, 156, 450, 184, WHITE}, {270, 204, 370, 232, LIGHTGREEN}, {100, 268, 228, 372, BLUE}, {256, 268, 384, 372, MAGENTA}, {412, 268, 540, 372, RED}};
    for (;;) {
        setfillstyle(SOLID_FILL, CYAN);
        bar(0, 0, 639, 479);
        setfillstyle(SOLID_FILL, BLACK);
        bar(72, 62, 580, 412);
        setfillstyle(SOLID_FILL, LIGHTGRAY);
        bar(60, 50, 568, 76);
        setcolor(BLACK);
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
        outtextxy(74, 56, "INDEX.HTM");
        setfillstyle(SOLID_FILL, DARKGRAY);
        bar(60, 76, 568, 400);
        delay(300);
        for (int k = 0; k < 7; k++) {
            int *b = box[k];
            for (int s = 1; s <= 10; s++) {         // drag a corner out
                int x = b[0] + (b[2] - b[0]) * s / 10, y = b[1] + (b[3] - b[1]) * s / 10;
                setfillstyle(SOLID_FILL, b[4]);
                bar(b[0], b[1], x, y);
                int size = imagesize(x, y, x + 20, y + 28);
                char *under = malloc(size);
                getimage(x, y, x + 20, y + 28, under);
                tip(x, y);
                delay(42);
                putimage(x, y, under, COPY_PUT);
                free(under);
            }
            delay(160);
        }
        setcolor(WHITE);
        for (int k = 4; k < 7; k++)
            for (int l = 0; l < 4; l++) {
                line(box[k][0] + 14, 292 + l * 18, box[k][2] - 14 - l * 12, 292 + l * 18);
                delay(60);
            }
        for (int i = 0; i < 6; i++) {               // it matches
            setcolor(i % 2 ? YELLOW : CYAN);
            setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
            rectangle(52, 42, 576, 408);
            setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
            delay(150);
        }
        delay(1800);
    }
    return 0;
}
