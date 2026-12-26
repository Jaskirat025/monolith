package app.monolith;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class MonolithWidgetProvider extends AppWidgetProvider {

    private static final int[] TASK_IDS = {
        R.id.widget_task_1,
        R.id.widget_task_2,
        R.id.widget_task_3,
        R.id.widget_task_4,
        R.id.widget_task_5,
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (appWidgetIds == null) return;
        RemoteViews views = buildViews(context);
        for (int appWidgetId : appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }

    static void updateAll(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            ComponentName provider = new ComponentName(context, MonolithWidgetProvider.class);
            int[] ids = manager.getAppWidgetIds(provider);
            if (ids == null || ids.length == 0) return;
            RemoteViews views = buildViews(context);
            for (int id : ids) manager.updateAppWidget(id, views);
        } catch (Exception ignored) {}
    }

    private static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_monolith);
        JSONObject snapshot = null;
        try {
            String raw = MonolithIntents.prefs(context).getString(MonolithIntents.KEY_WIDGET_SNAPSHOT, "");
            if (raw != null && !raw.isEmpty()) snapshot = new JSONObject(raw);
        } catch (Exception ignored) {}

        JSONObject labels = snapshot != null ? snapshot.optJSONObject("labels") : null;
        if (labels == null) labels = new JSONObject();

        String date = snapshot != null ? snapshot.optString("date", "") : "";
        String progress = snapshot != null ? snapshot.optString("progress", "") : "";
        String captureLabel = labels.optString("capture", context.getString(R.string.widget_capture));
        String focusLabel = labels.optString("focus", context.getString(R.string.widget_focus));
        String monolithLabel = labels.optString("monolith", context.getString(R.string.widget_monolith));
        String noTasks = labels.optString("noTasks", context.getString(R.string.widget_no_tasks));
        String monolithMinutes = labels.optString("monolithMinutes", context.getString(R.string.widget_monolith_minutes));

        views.setTextViewText(R.id.widget_date, date);
        views.setTextViewText(R.id.widget_progress, progress);
        views.setTextViewText(R.id.widget_btn_capture, captureLabel);
        views.setTextViewText(R.id.widget_btn_focus, focusLabel);
        views.setTextViewText(R.id.widget_btn_monolith, monolithLabel);
        views.setContentDescription(R.id.widget_btn_monolith, monolithMinutes);

        JSONArray tasks = snapshot != null ? snapshot.optJSONArray("tasks") : null;
        int taskCount = 0;
        if (tasks != null) {
            taskCount = Math.min(tasks.length(), TASK_IDS.length);
            for (int i = 0; i < TASK_IDS.length; i++) {
                if (i < taskCount) {
                    JSONObject task = tasks.optJSONObject(i);
                    boolean done = task != null && task.optBoolean("done", false);
                    String title = task != null ? task.optString("t", "") : "";
                    views.setViewVisibility(TASK_IDS[i], View.VISIBLE);
                    views.setTextViewText(TASK_IDS[i], (done ? "✓  " : "○  ") + title);
                    views.setTextColor(TASK_IDS[i], done ? 0xFF7C948F : 0xFFF4EFE6);
                } else {
                    views.setViewVisibility(TASK_IDS[i], View.GONE);
                }
            }
        }
        if (taskCount == 0) {
            views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
            views.setTextViewText(R.id.widget_empty, noTasks);
        } else {
            views.setViewVisibility(R.id.widget_empty, View.GONE);
        }

        PendingIntent openApp = launchIntent(context, 10, null, 0, null);
        views.setOnClickPendingIntent(R.id.widget_root, openApp);
        views.setOnClickPendingIntent(R.id.widget_header, openApp);
        views.setOnClickPendingIntent(R.id.widget_list, openApp);
        views.setOnClickPendingIntent(R.id.widget_btn_capture, launchIntent(context, 11, "capture", 0, ""));
        views.setOnClickPendingIntent(R.id.widget_btn_focus, launchIntent(context, 12, "focus", 25, null));
        views.setOnClickPendingIntent(
            R.id.widget_btn_monolith,
            launchIntent(context, 13, "monolith", MonolithIntents.getMonolithMinutes(context), null)
        );
        return views;
    }

    private static PendingIntent launchIntent(
        Context context,
        int requestCode,
        String action,
        int min,
        String text
    ) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(Intent.ACTION_MAIN);
        intent.addCategory(Intent.CATEGORY_LAUNCHER);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (action != null) {
            intent.putExtra(MonolithIntents.EXTRA_ACTION, action);
            if (min > 0) intent.putExtra(MonolithIntents.EXTRA_MIN, min);
            if (text != null) intent.putExtra(MonolithIntents.EXTRA_TEXT, text);
        }
        return PendingIntent.getActivity(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }
}
