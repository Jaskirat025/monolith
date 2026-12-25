package app.monolith;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Shared, local-only state for the native MONOLITH layer: user settings synced
 * from the web store, the active focus session, pending launch actions and the
 * home-screen widget snapshot. Backed by a private SharedPreferences file.
 */
final class MonolithIntents {

    static final String PREFS = "monolith_native";

    static final String EXTRA_ACTION = "monolith_action";
    static final String EXTRA_MIN = "monolith_min";
    static final String EXTRA_TEXT = "monolith_text";

    static final String KEY_BLOCKED_APPS = "blocked_apps";
    static final String KEY_BLOCK_DURING_FOCUS = "block_during_focus";
    static final String KEY_SILENCE_MONOLITH = "silence_monolith";
    static final String KEY_MONOLITH_MINUTES = "monolith_minutes";
    static final String KEY_UNLOCK_HOLD_MS = "unlock_hold_ms";
    static final String KEY_EMERGENCY_UNLOCKS = "emergency_unlocks";
    static final String KEY_LABELS = "labels";

    static final String KEY_FOCUS_ACTIVE = "focus_active";
    static final String KEY_FOCUS_ENDS_AT = "focus_ends_at";
    static final String KEY_FOCUS_MONOLITH = "focus_monolith";
    static final String KEY_FOCUS_TITLE = "focus_title";
    static final String KEY_GRACE_UNTIL = "grace_until";
    static final String KEY_SESSION_EMERGENCY_LEFT = "session_emergency_left";
    static final String KEY_DND_ACTIVE = "dnd_active";

    static final String KEY_WIDGET_SNAPSHOT = "widget_snapshot";

    private static final String KEY_PENDING_ACTION = "pending_action";
    private static final String KEY_PENDING_TEXT = "pending_text";
    private static final String KEY_PENDING_MIN = "pending_min";
    private static final String KEY_PENDING_MONOLITH = "pending_monolith";

    private static final long GRACE_MS = 5L * 60L * 1000L;

    private MonolithIntents() {}

    static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /* ---------- Settings synced from the web store ---------- */

    static Set<String> getBlockedApps(Context context) {
        Set<String> result = new HashSet<>();
        String raw = prefs(context).getString(KEY_BLOCKED_APPS, "[]");
        try {
            JSONArray array = new JSONArray(raw);
            for (int i = 0; i < array.length(); i++) {
                String pkg = array.optString(i, "");
                if (!pkg.isEmpty()) result.add(pkg);
            }
        } catch (JSONException ignored) {}
        return result;
    }

    static boolean isBlockDuringFocus(Context context) {
        return prefs(context).getBoolean(KEY_BLOCK_DURING_FOCUS, false);
    }

    static boolean isSilenceMonolith(Context context) {
        return prefs(context).getBoolean(KEY_SILENCE_MONOLITH, true);
    }

    static int getMonolithMinutes(Context context) {
        int value = prefs(context).getInt(KEY_MONOLITH_MINUTES, 40);
        return value <= 0 ? 40 : Math.min(240, value);
    }

    static int getUnlockHoldMs(Context context) {
        int value = prefs(context).getInt(KEY_UNLOCK_HOLD_MS, 4000);
        return Math.max(500, Math.min(15000, value));
    }

    static int getEmergencyUnlocks(Context context) {
        int value = prefs(context).getInt(KEY_EMERGENCY_UNLOCKS, 1);
        return Math.max(0, Math.min(5, value));
    }

    static JSONObject getLabels(Context context) {
        JSONObject defaults = new JSONObject();
        try {
            defaults.put("blockedTitle", "Monolith Mode is active");
            defaults.put("blockedBody", "This app is sealed until your focus session ends.");
            defaults.put("blockedHold", "Hold to unlock");
            defaults.put("blockedUnlocking", "Keep holding…");
            defaults.put("blockedUnlocked", "Unlocked — returning to MONOLITH");
            defaults.put("blockedEmergency", "Emergency unlock ({count} left)");
            defaults.put("blockedEmergencyNone", "No emergency unlocks left");
            defaults.put("blockedBack", "Back to focus");
            defaults.put("blockedHome", "Go to home screen");
            defaults.put("blockedGrace", "Emergency grace: {minutes} min");
            defaults.put("blockedDone", "Focus session complete");
            defaults.put("notifRunning", "Focus in progress");
        } catch (JSONException ignored) {}
        String raw = prefs(context).getString(KEY_LABELS, "");
        if (raw == null || raw.isEmpty()) return defaults;
        try {
            JSONObject stored = new JSONObject(raw);
            JSONArray names = stored.names();
            if (names != null) {
                for (int i = 0; i < names.length(); i++) {
                    String key = names.optString(i);
                    String value = stored.optString(key, null);
                    if (key != null && value != null && !value.isEmpty()) {
                        defaults.put(key, value);
                    }
                }
            }
        } catch (JSONException ignored) {}
        return defaults;
    }

    /* ---------- Focus session & app blocking ---------- */

    static void beginFocus(Context context, long endsAt, long durationSeconds, String title, boolean monolith) {
        long fallback = System.currentTimeMillis() + Math.max(1L, durationSeconds) * 1000L;
        long resolvedEndsAt = endsAt > System.currentTimeMillis() ? endsAt : fallback;
        prefs(context).edit()
            .putBoolean(KEY_FOCUS_ACTIVE, true)
            .putLong(KEY_FOCUS_ENDS_AT, resolvedEndsAt)
            .putBoolean(KEY_FOCUS_MONOLITH, monolith)
            .putString(KEY_FOCUS_TITLE, title == null ? "" : title)
            .putLong(KEY_GRACE_UNTIL, 0L)
            .putInt(KEY_SESSION_EMERGENCY_LEFT, getEmergencyUnlocks(context))
            .apply();
    }

    static void endFocus(Context context) {
        prefs(context).edit()
            .putBoolean(KEY_FOCUS_ACTIVE, false)
            .putLong(KEY_FOCUS_ENDS_AT, 0L)
            .putLong(KEY_GRACE_UNTIL, 0L)
            .apply();
    }

    static boolean isFocusActive(Context context) {
        SharedPreferences p = prefs(context);
        if (!p.getBoolean(KEY_FOCUS_ACTIVE, false)) return false;
        long endsAt = p.getLong(KEY_FOCUS_ENDS_AT, 0L);
        if (endsAt > 0L && endsAt <= System.currentTimeMillis()) {
            p.edit()
                .putBoolean(KEY_FOCUS_ACTIVE, false)
                .putLong(KEY_FOCUS_ENDS_AT, 0L)
                .putLong(KEY_GRACE_UNTIL, 0L)
                .apply();
            return false;
        }
        return true;
    }

    static boolean isMonolithFocus(Context context) {
        return isFocusActive(context) && prefs(context).getBoolean(KEY_FOCUS_MONOLITH, false);
    }

    static long getFocusEndsAt(Context context) {
        return isFocusActive(context) ? prefs(context).getLong(KEY_FOCUS_ENDS_AT, 0L) : 0L;
    }

    static boolean shouldBlockPackage(Context context, String packageName) {
        if (packageName == null || packageName.isEmpty()) return false;
        if (packageName.equals(context.getPackageName())) return false;
        if (!getBlockedApps(context).contains(packageName)) return false;
        if (!isFocusActive(context)) return false;
        boolean monolith = prefs(context).getBoolean(KEY_FOCUS_MONOLITH, false);
        if (!monolith && !isBlockDuringFocus(context)) return false;
        if (System.currentTimeMillis() < prefs(context).getLong(KEY_GRACE_UNTIL, 0L)) return false;
        return true;
    }

    static int getEmergencyLeft(Context context) {
        SharedPreferences p = prefs(context);
        return p.getInt(KEY_SESSION_EMERGENCY_LEFT, getEmergencyUnlocks(context));
    }

    static boolean useEmergencyUnlock(Context context) {
        if (!isFocusActive(context)) return false;
        SharedPreferences p = prefs(context);
        int left = p.getInt(KEY_SESSION_EMERGENCY_LEFT, getEmergencyUnlocks(context));
        if (left <= 0) return false;
        p.edit()
            .putInt(KEY_SESSION_EMERGENCY_LEFT, left - 1)
            .putLong(KEY_GRACE_UNTIL, System.currentTimeMillis() + GRACE_MS)
            .apply();
        return true;
    }

    /* ---------- Do Not Disturb ---------- */

    static void maybeSilenceForFocus(Context context, boolean monolith) {
        if (!monolith || !isSilenceMonolith(context)) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || !nm.isNotificationPolicyAccessGranted()) return;
        try {
            if (prefs(context).getBoolean(KEY_DND_ACTIVE, false)) return;
            prefs(context).edit().putBoolean(KEY_DND_ACTIVE, true).apply();
            nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        } catch (Exception ignored) {}
    }

    static void restoreDnd(Context context) {
        if (!prefs(context).getBoolean(KEY_DND_ACTIVE, false)) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && nm.isNotificationPolicyAccessGranted()) {
            try {
                nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
            } catch (Exception ignored) {}
        }
        prefs(context).edit().putBoolean(KEY_DND_ACTIVE, false).apply();
    }

    static void syncDndWithGrace(Context context) {
        boolean grace = System.currentTimeMillis() < prefs(context).getLong(KEY_GRACE_UNTIL, 0L);
        if (grace) restoreDnd(context);
        else maybeSilenceForFocus(context, true);
    }

    /* ---------- Pending launch actions ---------- */

    static void storePending(Context context, String action, String text, int min, boolean monolith) {
        if (action == null || action.isEmpty() || "none".equals(action)) return;
        SharedPreferences.Editor editor = prefs(context).edit().putString(KEY_PENDING_ACTION, action);
        if (text != null) editor.putString(KEY_PENDING_TEXT, text);
        else editor.remove(KEY_PENDING_TEXT);
        if (min > 0) editor.putInt(KEY_PENDING_MIN, Math.min(240, min));
        else editor.remove(KEY_PENDING_MIN);
        editor.putBoolean(KEY_PENDING_MONOLITH, monolith);
        editor.apply();
    }

    static JSONObject peekPending(Context context) {
        SharedPreferences p = prefs(context);
        String action = p.getString(KEY_PENDING_ACTION, null);
        if (action == null || action.isEmpty()) return null;
        JSONObject out = new JSONObject();
        try {
            out.put("action", action);
            if (p.contains(KEY_PENDING_TEXT)) out.put("text", p.getString(KEY_PENDING_TEXT, ""));
            if (p.contains(KEY_PENDING_MIN)) out.put("min", p.getInt(KEY_PENDING_MIN, 0));
            out.put("monolith", p.getBoolean(KEY_PENDING_MONOLITH, false));
        } catch (JSONException ignored) {}
        return out;
    }

    static JSONObject consumePending(Context context) {
        JSONObject pending = peekPending(context);
        if (pending != null) {
            prefs(context).edit()
                .remove(KEY_PENDING_ACTION)
                .remove(KEY_PENDING_TEXT)
                .remove(KEY_PENDING_MIN)
                .remove(KEY_PENDING_MONOLITH)
                .apply();
        }
        return pending;
    }

    /** Translates share targets, monolith:// deep links and widget/tile extras into a pending action. */
    static void captureIntent(Context context, Intent intent) {
        if (intent == null) return;
        String action = null;
        String text = null;
        int min = 0;
        boolean monolith = false;
        String intentAction = intent.getAction();

        if (Intent.ACTION_SEND.equals(intentAction)) {
            CharSequence shared = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if (shared != null && shared.length() > 0) {
                action = "capture";
                text = shared.toString();
            }
        } else if (Intent.ACTION_VIEW.equals(intentAction) && intent.getData() != null) {
            Uri uri = intent.getData();
            if ("monolith".equalsIgnoreCase(uri.getScheme())) {
                String host = uri.getHost();
                String queryAction = uri.getQueryParameter("action");
                if (queryAction != null && !queryAction.isEmpty()) host = queryAction;
                String qMin = uri.getQueryParameter("min");
                if (qMin != null) {
                    try {
                        min = Integer.parseInt(qMin.trim());
                    } catch (NumberFormatException ignored) {}
                }
                String mono = uri.getQueryParameter("monolith");
                monolith = "1".equals(mono) || "true".equalsIgnoreCase(mono);
                String safeHost = host == null ? "" : host.toLowerCase(Locale.US);
                if ("focus".equals(safeHost)) {
                    action = monolith ? "monolith" : "focus";
                } else if ("monolith".equals(safeHost)) {
                    action = "monolith";
                    monolith = true;
                } else if ("wrapped".equals(safeHost)) {
                    action = "wrapped";
                } else if ("receipt".equals(safeHost)) {
                    action = "receipt";
                } else if ("habits".equals(safeHost)) {
                    action = "habits";
                } else if ("tasks".equals(safeHost)) {
                    action = "tasks";
                } else if ("share".equals(safeHost) || "capture".equals(safeHost)) {
                    action = "share";
                    text = uri.getQueryParameter("text");
                    if (text == null) text = uri.getQueryParameter("capture");
                    if (text == null) text = "";
                } else if (!safeHost.isEmpty()) {
                    action = safeHost;
                }
            }
        }

        Bundle extras = intent.getExtras();
        if (extras != null) {
            Object extraAction = extras.get(EXTRA_ACTION);
            if (extraAction instanceof String && !((String) extraAction).isEmpty()) {
                action = (String) extraAction;
            }
            Object extraMin = extras.get(EXTRA_MIN);
            if (extraMin instanceof Number) {
                min = ((Number) extraMin).intValue();
            } else if (extraMin instanceof String) {
                try {
                    min = Integer.parseInt(((String) extraMin).trim());
                } catch (NumberFormatException ignored) {}
            }
            Object extraText = extras.get(EXTRA_TEXT);
            if (extraText != null) text = String.valueOf(extraText);
            Object extraMonolith = extras.get("monolith");
            if (extraMonolith instanceof Boolean) monolith = (Boolean) extraMonolith;
            else if (extraMonolith instanceof String) {
                String value = (String) extraMonolith;
                monolith = "1".equals(value) || "true".equalsIgnoreCase(value);
            }
        }

        if (action == null || action.isEmpty() || "none".equals(action)) return;
        if ("monolith".equals(action)) monolith = true;
        if ("capture".equals(action) && text == null) text = "";
        if (min < 0) min = 0;
        if (min > 240) min = 240;
        storePending(context, action, text, min, monolith);
    }
}
