package app.monolith;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

import org.json.JSONObject;

import java.util.Locale;

/**
 * Ongoing foreground service for an active focus session. It keeps the timer
 * notification alive, applies Do Not Disturb in Monolith Mode (when allowed)
 * and clears the native blocking state when the session ends or is stopped.
 */
public class FocusService extends Service {

    private static final String CHANNEL_ID = "monolith_focus";
    private static final int NOTIFICATION_ID = 4101;

    static final String ACTION_START = "app.monolith.action.START_FOCUS";
    static final String ACTION_STOP = "app.monolith.action.STOP_FOCUS";
    static final String EXTRA_ENDS_AT = "endsAt";
    static final String EXTRA_DURATION = "durationSeconds";
    static final String EXTRA_TITLE = "title";
    static final String EXTRA_MONOLITH = "monolith";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean running = false;
    private boolean monolithActive = false;
    private long endsAt = 0L;
    private String title = "";

    private final Runnable ticker = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            long remaining = Math.max(0L, endsAt - System.currentTimeMillis());
            if (remaining <= 0L) {
                finishSession();
                return;
            }
            updateNotification(remaining);
            if (monolithActive) {
                MonolithIntents.syncDndWithGrace(FocusService.this);
            }
            handler.postDelayed(this, 1000L);
        }
    };

    static void start(Context context, long endsAt, long durationSeconds, String title, boolean monolith) {
        Intent intent = new Intent(context, FocusService.class)
            .setAction(ACTION_START)
            .putExtra(EXTRA_ENDS_AT, endsAt)
            .putExtra(EXTRA_DURATION, durationSeconds)
            .putExtra(EXTRA_TITLE, title == null ? "" : title)
            .putExtra(EXTRA_MONOLITH, monolith);
        try {
            context.startForegroundService(intent);
        } catch (Exception error) {
            try {
                context.startService(intent);
            } catch (Exception ignored) {}
        }
    }

    static void stop(Context context) {
        try {
            Intent intent = new Intent(context, FocusService.class).setAction(ACTION_STOP);
            context.startService(intent);
        } catch (Exception error) {
            try {
                context.stopService(new Intent(context, FocusService.class));
            } catch (Exception ignored) {}
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (ACTION_START.equals(action)) {
            handleStart(intent);
        } else if (ACTION_STOP.equals(action)) {
            finishSession();
        }
        return START_NOT_STICKY;
    }

    private void handleStart(Intent intent) {
        endsAt = intent.getLongExtra(EXTRA_ENDS_AT, System.currentTimeMillis() + 25L * 60L * 1000L);
        long duration = intent.getLongExtra(EXTRA_DURATION, 25L * 60L);
        if (endsAt <= System.currentTimeMillis()) {
            endsAt = System.currentTimeMillis() + Math.max(1L, duration) * 1000L;
        }
        monolithActive = intent.getBooleanExtra(EXTRA_MONOLITH, false);
        String incomingTitle = intent.getStringExtra(EXTRA_TITLE);
        if (incomingTitle == null || incomingTitle.trim().isEmpty()) {
            JSONObject labels = MonolithIntents.getLabels(this);
            title = labels.optString("notifRunning", getString(R.string.focus_channel_name));
        } else {
            title = incomingTitle;
        }
        running = true;
        ensureChannel();
        Notification notification = buildNotification(title, Math.max(0L, endsAt - System.currentTimeMillis()));
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                ServiceCompat.startForeground(
                    this,
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception ignored) {}
        if (monolithActive) {
            MonolithIntents.maybeSilenceForFocus(this, true);
        } else {
            MonolithIntents.restoreDnd(this);
        }
        handler.removeCallbacks(ticker);
        handler.post(ticker);
    }

    private void finishSession() {
        running = false;
        handler.removeCallbacks(ticker);
        MonolithIntents.endFocus(this);
        MonolithIntents.restoreDnd(this);
        try {
            stopForeground(true);
        } catch (Exception ignored) {}
        stopSelf();
    }

    private void updateNotification(long remainingMs) {
        Notification notification = buildNotification(title, remainingMs);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIFICATION_ID, notification);
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            getString(R.string.focus_channel_name),
            NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription(getString(R.string.focus_channel_desc));
        channel.setShowBadge(false);
        channel.setSound(null, null);
        nm.createNotificationChannel(channel);
    }

    private Notification buildNotification(String sessionTitle, long remainingMs) {
        long totalSeconds = Math.max(0L, remainingMs / 1000L);
        long minutes = totalSeconds / 60L;
        long seconds = totalSeconds % 60L;
        String clock = String.format(Locale.US, "%02d:%02d", minutes, seconds);
        JSONObject labels = MonolithIntents.getLabels(this);
        String runningLabel = labels.optString("notifRunning", getString(R.string.focus_channel_name));
        String text = runningLabel + " · " + clock;

        Intent open = new Intent(this, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            this,
            0,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_monolith)
            .setContentTitle(sessionTitle == null || sessionTitle.isEmpty() ? "MONOLITH" : sessionTitle)
            .setContentText(text)
            .setContentIntent(contentIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build();
    }

    @Override
    public void onDestroy() {
        running = false;
        handler.removeCallbacks(ticker);
        MonolithIntents.restoreDnd(this);
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
