package app.monolith;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.Intent;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;

/**
 * Local-only accessibility service used by Monolith Mode. It checks the
 * foreground package only while a focus session is active and shows the
 * Monolith seal when that package is in the user's sealed list. It never reads
 * screen content and sends nothing off the device.
 */
public class AppBlockerAccessibilityService extends AccessibilityService {

    private long lastLaunchAt = 0L;
    private String lastPackage = "";

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        AccessibilityServiceInfo info = getServiceInfo();
        if (info != null) {
            info.eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED;
            info.feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC;
            info.notificationTimeout = 80;
            setServiceInfo(info);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;
        if (event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence packageValue = event.getPackageName();
        if (packageValue == null) return;
        String pkg = packageValue.toString();
        if (BlockOverlayActivity.isShowing) return;
        if (!MonolithIntents.shouldBlockPackage(this, pkg)) return;

        long now = SystemClock.elapsedRealtime();
        if (pkg.equals(lastPackage) && now - lastLaunchAt < 900L) return;
        lastPackage = pkg;
        lastLaunchAt = now;

        Intent intent = new Intent(this, BlockOverlayActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(BlockOverlayActivity.EXTRA_PACKAGE, pkg);
        try {
            startActivity(intent);
        } catch (Exception ignored) {}
    }

    @Override
    public void onInterrupt() {}
}
