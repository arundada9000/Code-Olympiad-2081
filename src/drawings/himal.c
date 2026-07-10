// Morning over the Himal. Every ridge is the same function with a different seed.
#include <graphics.h>
#include <stdlib.h>
#include <math.h>
#include <dos.h>

int ridge[641];

void split(int l, int r, float rough) {     // midpoint displacement
    if (r - l < 2)
        return;
    int m = (l + r) / 2;
    ridge[m] = (ridge[l] + ridge[r]) / 2 + (rand() % 200 - 100) * rough / 100;
    split(l, m, rough * 0.55);
    split(m, r, rough * 0.55);
}

void mountain(int left, int mid, int right, float rough, int color, int snow) {
    ridge[0] = left; ridge[320] = mid; ridge[640] = right;
    split(0, 320, rough);
    split(320, 640, rough);
    for (int x = 0; x < 640; x++) {
        setcolor(color);
        line(x, ridge[x], x, 479);
        if (snow && ridge[x] < snow) {
            setcolor(WHITE);
            line(x, ridge[x], x, snow - (snow - ridge[x]) / 3 + rand() % 9);
        }
        if (x % 8 == 0)
            delay(6);
    }
}

int main() {
    int gd = DETECT, gm;
    initgraph(&gd, &gm, "");
    srand(2081);

    int sky[5] = {BLUE, LIGHTBLUE, LIGHTMAGENTA, LIGHTRED, YELLOW};
    for (int y = 0; y < 400; y++)           // dither one colour into the next
        for (int x = 0; x < 640; x++) {
            float band = y / 82.0;
            int k = band;
            putpixel(x, y, sky[k + (band - k > ((x * 7 + y * 13) % 16) / 16.0 && k < 4)]);
        }
    setcolor(WHITE);
    setfillstyle(SOLID_FILL, WHITE);
    fillellipse(452, 210, 30, 30);
    delay(200);

    mountain(330, 130, 300, 110, LIGHTBLUE, 250);
    mountain(300, 350, 260, 70, BLUE, 0);
    mountain(400, 360, 420, 46, GREEN, 0);
    mountain(440, 450, 425, 20, BLACK, 0);
    getch();
    return 0;
}
