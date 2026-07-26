// A dot matrix printer. It prints the titles on this blog, one head pass at a time.
#include <graphics.h>
#include <string.h>
#include <dos.h>

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    char *text[9] = {"why 7 8 5", "127 == 127", "128 != 128", "*p++ or (*p)++", "1 4 3 2", "AD = AB", "low <= high", "return 0;", ""};
    setfillstyle(SOLID_FILL, BLUE);
    bar(0, 0, 639, 479);
    setfillstyle(SOLID_FILL, LIGHTGRAY);            // the body
    bar(60, 320, 580, 440);
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(60, 320, 580, 340);
    bar(80, 440, 130, 456);
    bar(510, 440, 560, 456);
    setcolor(BLACK);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    outtextxy(90, 380, "FX-2081");

    for (int top = 0; ; top++) {
        for (int feed = 0; feed < 34; feed += 17) { // the paper climbs half a line at a time
            for (int row = 0; row < 9; row++) {
                int y = 300 - row * 34 - feed + 17;
                int k = ((top - row) % 9 + 9) % 9;
                setfillstyle(SOLID_FILL, (top - row) % 2 ? WHITE : LIGHTGRAY);
                bar(130, y, 510, y + 33);
                setfillstyle(SOLID_FILL, BLUE);     // sprocket holes
                bar(140, y + 12, 148, y + 20);
                bar(492, y + 12, 500, y + 20);
                if (row > 0 && top >= row) {
                    setcolor(BLACK);
                    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
                    outtextxy(168, y + 9, text[k]);
                }
            }
            setfillstyle(SOLID_FILL, DARKGRAY);
            bar(60, 320, 580, 340);
            setfillstyle(SOLID_FILL, BLUE);
            bar(130, 0, 510, 10);
            delay(70);
        }
        int k = top % 9, n = strlen(text[k]);
        setfillstyle(SOLID_FILL, top % 2 ? WHITE : LIGHTGRAY);
        bar(150, 283, 490, 316);
        for (int i = 0; i <= n + 2; i++) {          // the head
            setfillstyle(SOLID_FILL, DARKGRAY);
            bar(60, 320, 580, 340);
            setfillstyle(SOLID_FILL, RED);
            bar(166 + i * 16, 318, 190 + i * 16, 336);
            if (i < n) {
                char one[2] = {text[k][i], 0};
                setcolor(BLACK);
                outtextxy(168 + i * 16, 292, one);
            }
            setfillstyle(SOLID_FILL, i % 2 ? LIGHTGREEN : GREEN);
            bar(540, 384, 556, 394);
            delay(55);
        }
        delay(260);
    }
    return 0;
}
