// One in the morning in Kirtipur. The average commit happens about now.
#include <graphics.h>
#include <stdlib.h>
#include <dos.h>
#include <conio.h>

void desk_lamp(int on) {
    int cone[] = {104, 262, 36, 400, 216, 400, 140, 262};
    setcolor(on ? BROWN : BLACK);
    setfillstyle(on ? CLOSE_DOT_FILL : SOLID_FILL, on ? YELLOW : BLACK);
    fillpoly(4, cone);
    setcolor(RED);
    setfillstyle(SOLID_FILL, RED);
    int shade[] = {104, 262, 140, 262, 132, 232, 112, 232};
    fillpoly(4, shade);
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    line(122, 232, 60, 290);
    line(60, 290, 74, 398);
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
    bar(50, 394, 100, 400);
}

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");

    setfillstyle(SOLID_FILL, BLUE);         // the night outside
    bar(40, 30, 420, 260);
    setfillstyle(SOLID_FILL, WHITE);
    setcolor(WHITE);
    fillellipse(350, 80, 24, 24);
    setfillstyle(SOLID_FILL, BLUE);
    setcolor(BLUE);
    fillellipse(360, 73, 22, 22);
    for (int i = 0; i < 40; i++)
        putpixel(44 + rand() % 370, 34 + rand() % 110, WHITE);
    delay(150);

    setfillstyle(SOLID_FILL, BLACK);        // houses up the hill
    setcolor(BLACK);
    for (int i = 0; i < 12; i++) {
        int x = 40 + i * 32, top = 200 - (i < 7 ? i * 9 : (12 - i) * 11) - rand() % 16;
        setfillstyle(SOLID_FILL, BLACK);
        bar(x, top, x + 30, 260);
        for (int j = 0; j < 6; j++) {
            setfillstyle(SOLID_FILL, rand() % 5 ? BLACK : YELLOW);
            bar(x + 5 + (j % 2) * 12, top + 8 + (j / 2) * 14, x + 11 + (j % 2) * 12, top + 14 + (j / 2) * 14);
        }
        delay(40);
    }
    setcolor(BROWN);
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    rectangle(40, 30, 420, 260);
    line(230, 30, 230, 260);
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);

    setfillstyle(SOLID_FILL, BROWN);        // desk
    bar(0, 400, 639, 424);
    setfillstyle(SOLID_FILL, DARKGRAY);
    bar(230, 214, 540, 384);                // screen
    bar(360, 384, 410, 400);
    setfillstyle(SOLID_FILL, BLUE);
    bar(240, 224, 530, 374);
    setfillstyle(SOLID_FILL, LIGHTGRAY);
    bar(240, 224, 530, 234);
    delay(200);

    desk_lamp(1);

    setfillstyle(SOLID_FILL, WHITE);        // tea
    bar(566, 368, 600, 400);
    setcolor(WHITE);
    ellipse(602, 382, 270, 90, 9, 8);
    setfillstyle(SOLID_FILL, BROWN);
    bar(570, 368, 596, 372);

    settextstyle(DEFAULT_FONT, HORIZ_DIR, 4);
    setcolor(LIGHTRED);
    outtextxy(462, 60, "1:00");
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 1);
    outtextxy(600, 84, "AM");

    int lamp = 1;
    char *text[7] = {"$ git add .", "$ git commit -m \"fix it\"", "1 file changed", "$ git push", "rejected", "$ git pull", "$ just one more thing"};
    setcolor(YELLOW);
    for (int line = 0, t = 0; ; line = (line + 1) % 7) {
        if (line == 0) {
            setfillstyle(SOLID_FILL, BLUE);
            bar(240, 235, 530, 374);
        }
        for (int i = 0; text[line][i]; i++, t++) {
            char one[2] = {text[line][i], 0};
            setcolor(line == 4 ? LIGHTRED : line == 2 ? LIGHTGREEN : YELLOW);
            outtextxy(254 + i * 8, 246 + line * 17, one);
            setfillstyle(SOLID_FILL, BLACK); // steam
            bar(570, 330, 598, 365);
            setcolor(LIGHTGRAY);
            arc(578, 352 - t % 6, 90, 270, 5);
            arc(578, 342 - t % 6, 270, 90, 5);
            arc(590, 352 - (t + 3) % 6, 90, 270, 5);
            if (kbhit()) {                  // tap: the lamp
                getch();
                lamp = !lamp;
                desk_lamp(lamp);
            }
            delay(95);
        }
        delay(600);
    }
    return 0;
}
