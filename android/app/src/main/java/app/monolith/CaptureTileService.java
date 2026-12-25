package app.monolith;

import android.app.PendingIntent;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

import org.json.JSONObject;

/** Quick Settings tile that opens the Today capture bar. */
public class CaptureTileService extends TileService {

    @Override
    public void onStartListening() {
        super.onStartListening();
        Tile tile = getQsTile();
        if (tile == null) return;
        JSONObject labels = MonolithIntents.getLabels(this);
        tile.setLabel(labels.optString("tileCapture", getString(R.string.tile_capture)));
        tile.setIcon(Icon.createWithResource(this, R.drawable.ic_tile_capture));
        tile.setState(Tile.STATE_INACTIVE);
        tile.updateTile();
    }

    @Override
    public void onClick() {
        super.onClick();
        launchCapture();
    }

    private void launchCapture() {
        Intent intent = new Intent(this, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(MonolithIntents.EXTRA_ACTION, "capture")
            .putExtra(MonolithIntents.EXTRA_TEXT, "");
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                PendingIntent pending = PendingIntent.getActivity(
                    this,
                    102,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                startActivityAndCollapse(pending);
            } else {
                startActivityAndCollapse(intent);
            }
        } catch (Exception ignored) {}
    }
}
