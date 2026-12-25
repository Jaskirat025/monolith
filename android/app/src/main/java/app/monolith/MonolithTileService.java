package app.monolith;

import android.app.PendingIntent;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

import org.json.JSONObject;

/** Quick Settings tile that starts a sealed Monolith Mode session. */
public class MonolithTileService extends TileService {

    @Override
    public void onStartListening() {
        super.onStartListening();
        Tile tile = getQsTile();
        if (tile == null) return;
        JSONObject labels = MonolithIntents.getLabels(this);
        tile.setLabel(labels.optString("tileMonolith", getString(R.string.tile_monolith)));
        tile.setIcon(Icon.createWithResource(this, R.drawable.ic_tile_monolith));
        tile.setState(MonolithIntents.isFocusActive(this) ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        tile.updateTile();
    }

    @Override
    public void onClick() {
        super.onClick();
        launchMonolith();
    }

    private void launchMonolith() {
        Intent intent = new Intent(this, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(MonolithIntents.EXTRA_ACTION, "monolith")
            .putExtra(MonolithIntents.EXTRA_MIN, MonolithIntents.getMonolithMinutes(this));
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                PendingIntent pending = PendingIntent.getActivity(
                    this,
                    101,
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
