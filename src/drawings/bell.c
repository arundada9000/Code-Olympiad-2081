// The bell that ends the paper. Press a key to ring it.
#include <graphics.h>
#include <math.h>
#include <conio.h>
#include <dos.h>

void draw(float swing) {
    int cx = 320, cy = 90;
    float s = sin(swing), c = cos(swing);
    int shape[] = {-22, 20, -52, 60, -66, 190, -96, 226, 96, 226, 66, 190, 52, 60, 22, 20};
    int p[16];
    for (int i = 0; i < 8; i++) {
        p[2 * i] = cx + shape[2 * i] * c - shape[2 * i + 1] * s;
        p[2 * i + 1] = cy + shape[2 * i] * s + shape[2 * i + 1] * c;
    }
    setfillstyle(SOLID_FILL, BROWN);
    setcolor(BROWN);
    fillellipse(cx - 244 * sin(swing * 0.6), cy + 244 * cos(swing * 0.6), 17, 17);
    setcolor(YELLOW);
    setfillstyle(SOLID_FILL, YELLOW);
    fillpoly(8, p);
    setcolor(WHITE);
    setlinestyle(SOLID_LINE, 0, THICK_WIDTH);
    line(cx - 36 * c - 70 * s, cy - 36 * s + 70 * c, cx - 46 * c - 170 * s, cy - 46 * s + 170 * c);
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
}

int main() {
    int gd = DETECT, gm, page = 0;
    initgraph(&gd, &gm, "");
    float angle = 0.5, speed = 0;
    for (;;) {
        setactivepage(page);
        setfillstyle(SOLID_FILL, BLUE);
        bar(0, 0, 639, 479);
        setfillstyle(SOLID_FILL, DARKGRAY);
        bar(190, 60, 450, 78);
        bar(312, 78, 328, 100);
        draw(angle);
        setcolor(WHITE);
        settextstyle(DEFAULT_FONT, HORIZ_DIR, 3);
        outtextxy(224, 400, "PENS DOWN");
        setvisualpage(page);
        page = 1 - page;

        speed -= angle * 0.035;
        speed *= 0.994;
        angle += speed;
        if (kbhit()) {
            getch();
            speed += 0.12;
            for (int i = 0; i < 6; i++) {
                sound(i % 2 ? 1180 : 1480);
                delay(40);
            }
            nosound();
        }
        delay(33);
    }
    return 0;
}
