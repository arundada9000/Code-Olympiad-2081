// The flag of Nepal, built the way the constitution says: with a ruler and a compass.
#include <graphics.h>
#include <math.h>
#include <dos.h>

float ox = 200, oy = 440, unit = 290;   // A is the bottom left corner, AB is one unit

int px(float x) { return ox + x * unit + 0.5; }
int py(float y) { return oy - y * unit + 0.5; }

void guide(float x1, float y1, float x2, float y2) {
    setcolor(DARKGRAY);
    setlinestyle(DOTTED_LINE, 0, NORM_WIDTH);
    line(px(x1), py(y1), px(x2), py(y2));
    setlinestyle(SOLID_LINE, 0, NORM_WIDTH);
    delay(260);
}

void star(float x, float y, float in, float out, int points) {
    int p[64];
    for (int i = 0; i < points * 2; i++) {
        float a = i * M_PI / points + M_PI / 2, r = i % 2 ? in : out;
        p[2 * i] = px(x + r * cos(a));
        p[2 * i + 1] = py(y + r * sin(a));
    }
    fillpoly(points * 2, p);
}

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");

    float s = sqrt(2);
    float ex = 1 - 1 / s, ey = 1 / s;    // E lies on BD, one unit from B
    float gy = 1 + 1.0 / 3;              // G is the top of the staff side
    guide(0, 0, 1, 0);                   // AB
    guide(0, 0, 0, gy);                  // AC
    guide(1, 0, 0, 1);                   // BD
    guide(0, ey, 1, ey);                 // FG, through E

    // Crimson shape inside a blue border.
    int body[] = {px(0), py(0), px(1), py(0), px(ex), py(ey), px(1), py(ey), px(0), py(gy)};
    setcolor(BLUE);
    setfillstyle(SOLID_FILL, BLUE);
    float b = 0.042;
    int border[] = {px(-b), py(-b), px(1 + 2.4 * b), py(-b), px(ex + 2.4 * b), py(ey - b),
                    px(1 + 3.1 * b), py(ey - b), px(-b), py(gy + 1.9 * b)};
    fillpoly(5, border);
    delay(300);
    setcolor(RED);
    setfillstyle(SOLID_FILL, RED);
    fillpoly(5, body);
    delay(300);

    // The moon: a big circle with a smaller bite, and sixteen rays of which eight show.
    float mx = 0.25, my = ey + 0.16;
    setcolor(WHITE);
    setfillstyle(SOLID_FILL, WHITE);
    fillellipse(px(mx), py(my), 0.145 * unit, 0.145 * unit);
    setcolor(RED);
    setfillstyle(SOLID_FILL, RED);
    fillellipse(px(mx), py(my + 0.062), 0.142 * unit, 0.142 * unit);
    setcolor(WHITE);
    setfillstyle(SOLID_FILL, WHITE);
    star(mx, my - 0.016, 0.052, 0.082, 16);
    setcolor(RED);
    delay(300);

    // The sun: twelve triangles around a circle.
    setcolor(WHITE);
    star(0.25, 0.345, 0.115, 0.185, 12);
    delay(200);

    setcolor(LIGHTGRAY);
    settextstyle(DEFAULT_FONT, HORIZ_DIR, 1);
    outtextxy(500, 424, "AB = 1 unit");
    outtextxy(500, 438, "AC = 1 1/3 units");
    getch();
    closegraph();
    return 0;
}
