// Reading a program the way you should: one line, then what it printed.
#include <graphics.h>
#include <dos.h>

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    char *code[6] = {"int a = 5;", "a++;", "++a;", "a = a * 2;", "a--;", "printf(a);"};
    char *val[6] = {"5", "6", "7", "14", "13", "13"};
    for (;;) {
        setfillstyle(SOLID_FILL, BLUE);
        bar(0, 0, 639, 479);
        setcolor(WHITE);
        rectangle(24, 30, 400, 450);
        rectangle(28, 34, 396, 446);
        rectangle(430, 140, 616, 330);
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
        outtextxy(446, 152, "a");
        for (int l = 0; l < 6; l++) {
            setcolor(YELLOW);
            outtextxy(60, 84 + l * 58, code[l]);
        }
        for (int l = 0; l < 6; l++) {
            for (int s = 0; s < 9; s++) {           // the eye slides along the line
                setfillstyle(SOLID_FILL, s % 2 ? LIGHTCYAN : CYAN);
                bar(44, 106 + l * 58, 44 + s * 42, 110 + l * 58);
                delay(45);
            }
            for (int f = 0; f < 4; f++) {
                setfillstyle(SOLID_FILL, f % 2 ? GREEN : BLACK);
                bar(434, 184, 612, 326);
                setcolor(f % 2 ? WHITE : LIGHTGREEN);
                settextstyle(DEFAULT_FONT, HORIZ_DIR, 9);
                outtextxy(val[l][1] ? 452 : 488, 220, f < 3 ? "?" : val[l]);
                delay(f < 3 ? 90 : 460);
            }
            setfillstyle(SOLID_FILL, BLUE);
            bar(44, 106 + l * 58, 390, 110 + l * 58);
            settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
        }
        delay(1500);
    }
    return 0;
}
