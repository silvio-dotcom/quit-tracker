package io.github.silviodotcom.quittracker;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;

/** HUD-style chip progress row for Quit Quest Arcade widget. */
public final class WidgetPixelBlocks {
    private static final int COLOR_USED = 0xFF4B4580;
    private static final int COLOR_USED_DARK = 0xFF2AB89A;
    private static final int COLOR_EMPTY = 0xFFFF8A3D;
    private static final int COLOR_BORDER = 0xFF000000;

    private WidgetPixelBlocks() {}

    public static Bitmap progressRow(Context context, int widthPx, int heightPx, int progressPct) {
        int blocks = 10;
        int filled = Math.round((Math.max(0, Math.min(100, progressPct)) / 100f) * blocks);
        int gap = 2;
        int blockW = Math.max(4, (widthPx - gap * (blocks - 1)) / blocks);
        int h = Math.max(6, heightPx);
        Bitmap bmp = Bitmap.createBitmap(Math.max(1, widthPx), h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.FILL);
        for (int i = 0; i < blocks; i++) {
            int x = i * (blockW + gap);
            p.setColor(COLOR_BORDER);
            canvas.drawRect(x, 0, x + blockW, h, p);
            p.setColor(i < filled ? COLOR_USED : COLOR_EMPTY);
            canvas.drawRect(x + 2, 2, x + blockW - 2, h - 2, p);
            if (i < filled) {
                p.setColor(COLOR_USED_DARK);
                canvas.drawRect(x + 2, h - 4, x + blockW - 2, h - 2, p);
            }
        }
        return bmp;
    }
}
