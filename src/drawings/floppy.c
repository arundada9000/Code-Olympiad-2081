// 1.44 MB. Enough for every answer on this site, and the site.
#include <graphics.h>
#include <dos.h>

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    setfillstyle(SOLID_FILL, CYAN);
    bar(0, 0, 639, 479);

    setfillstyle(SOLID_FILL, BLACK);        // shadow, then the disk
    bar(190, 90, 480, 410);
    setfillstyle(SOLID_FILL, BLUE);
    setcolor(BLUE);
    int disk[] = {170, 70, 440, 70, 460, 90, 460, 390, 170, 390};
    fillpoly(5, disk);
    delay(200);
    setfillstyle(SOLID_FILL, LIGHTGRAY);    // shutter
    bar(230, 70, 400, 170);
    setfillstyle(SOLID_FILL, BLUE);
    bar(345, 84, 377, 156);
    setfillstyle(SOLID_FILL, BLACK);
    bar(182, 366, 196, 380);
    bar(434, 366, 448, 380);
    delay(200);
    setfillstyle(SOLID_FILL, WHITE);        // label
    bar(200, 210, 430, 390);
    setfillstyle(SOLID_FILL, RED);
    bar(200, 210, 430, 228);
    setcolor(LIGHTGRAY);
    for (int y = 262; y < 384; y += 28)
        line(212, y, 418, y);
    delay(200);

    setcolor(BLUE);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 2);
    char *label[4] = {"CODE OLYMPIAD", "2081", "ARCHIVE.ZIP", "do not format"};
    for (int l = 0; l < 4; l++)
        for (int i = 0; label[l][i]; i++) {
            char one[2] = {label[l][i], 0};
            outtextxy(214 + i * 16, 244 + l * 28, one);
            delay(45);
        }

    for (int t = 0; ; t++) {                // the drive light
        setfillstyle(SOLID_FILL, t % 7 < 3 ? LIGHTGREEN : GREEN);
        bar(560, 430, 584, 440);
        delay(160);
    }
    return 0;
}
