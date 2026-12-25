package app.monolith;

import android.Manifest;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.service.quicksettings.TileService;
import android.text.TextUtils;
import android.view.accessibility.AccessibilityManager;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@CapacitorPlugin(name = "MonolithNative")
public class MonolithNativePlugin extends Plugin {

    private static final int REQUEST_NOTIFICATIONS = 7311;

    /* ---------- Permissions & installed apps ---------- */

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        Context context = getContext();
        PackageManager pm = context.getPackageManager();
        Intent launcher = new Intent(Intent.ACTION_MAIN, null);
        launcher.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> resolved = pm.queryIntentActivities(launcher, 0);
        Set<String> seen = new HashSet<>();
        String self = context.getPackageName();
        JSArray apps = new JSArray();
        if (resolved != null) {
            for (ResolveInfo info : resolved) {
                if (info == null || info.activityInfo == null) continue;
                String pkg = info.activityInfo.packageName;
                if (pkg == null || pkg.equals(self) || seen.contains(pkg)) continue;
                seen.add(pkg);
                CharSequence label = info.loadLabel(pm);
                if (label == null || label.length() == 0) label = pkg;
                JSObject app = new JSObject();
                app.put("packageName", pkg);
                app.put("label", label.toString());
                apps.put(app);
            }
        }
        JSObject result = new JSObject();
        result.put("apps", apps);
        call.resolve(result);
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        Context context = getContext();
        JSObject result = new JSObject();
        result.put("accessibility", isAccessibilityServiceEnabled(context));
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        boolean policy = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            && nm != null
            && nm.isNotificationPolicyAccessGranted();
        result.put("notificationPolicy", policy);
        result.put("notifications", NotificationManagerCompat.from(context).areNotificationsEnabled());
        call.resolve(result);
    }

    private boolean isAccessibilityServiceEnabled(Context context) {
        ComponentName expected = new ComponentName(context, AppBlockerAccessibilityService.class);
        String enabled = Settings.Secure.getString(
            context.getContentResolver(),
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        );
        if (enabled != null) {
            TextUtils.SimpleStringSplitter splitter = new TextUtils.SimpleStringSplitter(':');
            splitter.setString(enabled);
            while (splitter.hasNext()) {
                ComponentName component = ComponentName.unflattenFromString(splitter.next());
                if (expected.equals(component)) return true;
            }
        }
        AccessibilityManager am = (AccessibilityManager) context.getSystemService(Context.ACCESSIBILITY_SERVICE);
        if (am != null) {
            List<AccessibilityServiceInfo> services = am.getEnabledAccessibilityServiceList(
                AccessibilityServiceInfo.FEEDBACK_ALL_MASK
            );
            if (services != null) {
                for (AccessibilityServiceInfo info : services) {
                    if (info.getResolveInfo() == null || info.getResolveInfo().serviceInfo == null) continue;
                    ComponentName component = new ComponentName(
                        info.getResolveInfo().serviceInfo.packageName,
                        info.getResolveInfo().serviceInfo.name
                    );
                    if (expected.equals(component)) return true;
                }
            }
        }
        return false;
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Context context = getContext();
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                final Activity activity = getActivity();
                if (activity != null) {
                    activity.runOnUiThread(() -> {
                        try {
                            ActivityCompat.requestPermissions(
                                activity,
                                new String[] { Manifest.permission.POST_NOTIFICATIONS },
                                REQUEST_NOTIFICATIONS
                            );
                        } catch (Exception ignored) {}
                    });
                }
            }
        }
        call.resolve();
    }

    private void openSettings(Intent intent) {
        try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            Context context = getContext();
            Activity activity = getActivity();
            if (activity != null) {
                activity.startActivity(intent);
            } else {
                context.startActivity(intent);
            }
        } catch (Exception ignored) {}
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        openSettings(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
        call.resolve();
    }

    @PluginMethod
    public void openNotificationPolicySettings(PluginCall call) {
        openSettings(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
        call.resolve();
    }

    @PluginMethod
    public void openAppNotificationSettings(PluginCall call) {
        Context context = getContext();
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName());
        openSettings(intent);
        call.resolve();
    }

    /* ---------- Settings, focus service & widget ---------- */

    @PluginMethod
    public void syncSettings(PluginCall call) {
        String json = call.getString("json");
        if (json == null) {
            call.resolve();
            return;
        }
        try {
            JSONObject payload = new JSONObject(json);
            JSONArray blocked = payload.optJSONArray("blockedApps");
            if (blocked == null) blocked = new JSONArray();
            int monolithMinutes = Math.max(1, Math.min(240, payload.optInt("monolithMinutes", 40)));
            int unlockHold = Math.max(500, Math.min(15000, payload.optInt("unlockHoldMs", 4000)));
            int emergency = Math.max(0, Math.min(5, payload.optInt("emergencyUnlocks", 1)));
            android.content.SharedPreferences.Editor editor = MonolithIntents.prefs(getContext()).edit();
            editor.putString(MonolithIntents.KEY_BLOCKED_APPS, blocked.toString());
            editor.putBoolean(MonolithIntents.KEY_BLOCK_DURING_FOCUS, payload.optBoolean("blockDuringFocus", false));
            editor.putBoolean(MonolithIntents.KEY_SILENCE_MONOLITH, payload.optBoolean("silenceMonolith", true));
            editor.putInt(MonolithIntents.KEY_MONOLITH_MINUTES, monolithMinutes);
            editor.putInt(MonolithIntents.KEY_UNLOCK_HOLD_MS, unlockHold);
            editor.putInt(MonolithIntents.KEY_EMERGENCY_UNLOCKS, emergency);
            JSONObject labels = payload.optJSONObject("labels");
            if (labels != null) editor.putString(MonolithIntents.KEY_LABELS, labels.toString());
            editor.apply();
            MonolithWidgetProvider.updateAll(getContext());
            Context context = getContext();
            try {
                TileService.requestListeningState(context, new ComponentName(context, MonolithTileService.class));
                TileService.requestListeningState(context, new ComponentName(context, CaptureTileService.class));
            } catch (Exception ignored) {}
            call.resolve();
        } catch (JSONException error) {
            call.reject("Invalid settings payload");
        }
    }

    @PluginMethod
    public void startFocus(PluginCall call) {
        Long endsAt = call.getLong("endsAt");
        Long duration = call.getLong("durationSeconds");
        String title = call.getString("title", "");
        Boolean monolithValue = call.getBoolean("monolith", false);
        boolean monolith = monolithValue != null && monolithValue;
        long seconds = duration != null && duration > 0 ? duration : 25L * 60L;
        long ends = endsAt != null ? endsAt : System.currentTimeMillis() + seconds * 1000L;
        Context context = getContext();
        MonolithIntents.beginFocus(context, ends, seconds, title == null ? "" : title, monolith);
        FocusService.start(context, ends, seconds, title == null ? "" : title, monolith);
        call.resolve();
    }

    @PluginMethod
    public void stopFocus(PluginCall call) {
        Context context = getContext();
        MonolithIntents.endFocus(context);
        FocusService.stop(context);
        call.resolve();
    }

    @PluginMethod
    public void updateWidget(PluginCall call) {
        String snapshot = call.getString("snapshot");
        if (snapshot != null) {
            Context context = getContext();
            MonolithIntents.prefs(context).edit()
                .putString(MonolithIntents.KEY_WIDGET_SNAPSHOT, snapshot)
                .apply();
            MonolithWidgetProvider.updateAll(context);
        }
        call.resolve();
    }

    /* ---------- Pending actions ---------- */

    private JSObject toJSObject(JSONObject pending) {
        JSObject result = new JSObject();
        if (pending == null) {
            result.put("action", "none");
            return result;
        }
        result.put("action", pending.optString("action", "none"));
        if (pending.has("text")) result.put("text", pending.optString("text", ""));
        if (pending.has("min")) result.put("min", pending.optInt("min", 0));
        result.put("monolith", pending.optBoolean("monolith", false));
        return result;
    }

    @PluginMethod
    public void getPendingAction(PluginCall call) {
        JSONObject pending = MonolithIntents.consumePending(getContext());
        call.resolve(toJSObject(pending));
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        Context context = getContext();
        if (context == null) return;
        MonolithIntents.captureIntent(context, intent);
        if (!hasListeners("pendingAction")) return;
        JSONObject pending = MonolithIntents.consumePending(context);
        if (pending == null) return;
        notifyListeners("pendingAction", toJSObject(pending), false);
    }

    /* ---------- Share sheet ---------- */

    @PluginMethod
    public void shareFile(PluginCall call) {
        String base64 = call.getString("base64");
        String filename = call.getString("filename");
        String mime = call.getString("mime", "application/octet-stream");
        String text = call.getString("text", null);
        JSObject result = new JSObject();
        if (base64 == null || filename == null) {
            result.put("shared", false);
            call.resolve(result);
            return;
        }
        try {
            int comma = base64.indexOf(',');
            if (base64.startsWith("data:") && comma > 0) base64 = base64.substring(comma + 1);
            byte[] bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);
            Context context = getContext();
            File dir = new File(context.getCacheDir(), "shared");
            if (!dir.exists() && !dir.mkdirs()) {
                // fall through; FileOutputStream will fail and return shared=false
            }
            String safeName = filename.replaceAll("[^A-Za-z0-9._-]", "_");
            if (safeName.isEmpty()) safeName = "monolith-share.png";
            File out = new File(dir, safeName);
            FileOutputStream stream = new FileOutputStream(out);
            try {
                stream.write(bytes);
            } finally {
                stream.close();
            }
            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", out);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime == null ? "application/octet-stream" : mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.isEmpty()) {
                send.putExtra(Intent.EXTRA_TEXT, text);
                send.putExtra(Intent.EXTRA_SUBJECT, filename);
            }
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            final Activity activity = getActivity();
            if (activity != null) {
                final String chooserTitle = text;
                activity.runOnUiThread(() -> {
                    try {
                        Intent chooser = Intent.createChooser(send, chooserTitle);
                        activity.startActivity(chooser);
                    } catch (Exception ignored) {}
                });
            } else {
                Intent chooser = Intent.createChooser(send, text);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                context.startActivity(chooser);
            }
            result.put("shared", true);
        } catch (Exception error) {
            result.put("shared", false);
        }
        call.resolve(result);
    }
}
