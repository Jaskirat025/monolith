package app.monolith;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.MotionEvent;
import android.view.View;
import android.view.animation.LinearInterpolator;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

/**
 * Full-screen Monolith seal shown on top of a sealed app while a focus session
 * is active. Leaving requires either a deliberate hold, an emergency grace
 * window (limited per session) or going back to focus / home.
 */
public class BlockOverlayActivity extends Activity {

    public static final String EXTRA_PACKAGE = "blocked_package";
    public static volatile boolean isShowing = false;

    private static final long GRACE_MINUTES = 5L;

    private FrameLayout holdButton;
    private View holdFill;
    private TextView holdLabel;
    private TextView emergencyButton;
    private String blockedPackage = "";
    private JSONObject labels;
    private long holdMs = 4000L;
    private long emergencyUntil = 0L;
    private boolean holdCompleted = false;
    private ValueAnimator holdAnimator;
    private final Handler handler = new Handler(Looper.getMainLooper());

    private final Runnable sessionWatch = new Runnable() {
        @Override
        public void run() {
            if (!MonolithIntents.shouldBlockPackage(BlockOverlayActivity.this, blockedPackage)) {
                finish();
                return;
            }
            handler.postDelayed(this, 1000L);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_block_overlay);
        try {
            getWindow().setStatusBarColor(Color.parseColor("#0B1917"));
            getWindow().setNavigationBarColor(Color.parseColor("#0B1917"));
        } catch (Exception ignored) {}

        blockedPackage = getIntent() == null ? "" : getIntent().getStringExtra(EXTRA_PACKAGE);
        if (blockedPackage == null) blockedPackage = "";
        labels = MonolithIntents.getLabels(this);
        holdMs = MonolithIntents.getUnlockHoldMs(this);

        TextView title = findViewById(R.id.overlay_title);
        TextView body = findViewById(R.id.overlay_body);
        holdButton = findViewById(R.id.overlay_hold);
        holdFill = findViewById(R.id.overlay_hold_fill);
        holdLabel = findViewById(R.id.overlay_hold_label);
        emergencyButton = findViewById(R.id.overlay_emergency);
        TextView backButton = findViewById(R.id.overlay_back);
        TextView homeButton = findViewById(R.id.overlay_home);

        title.setText(labels.optString("blockedTitle", "Monolith Mode is active"));
        body.setText(labels.optString("blockedBody", "This app is sealed until your focus session ends."));
        holdLabel.setText(labels.optString("blockedHold", "Hold to unlock"));
        backButton.setText(labels.optString("blockedBack", "Back to focus"));
        homeButton.setText(labels.optString("blockedHome", "Go to home screen"));
        refreshEmergencyLabel();

        holdButton.setOnTouchListener((view, event) -> {
            int action = event.getActionMasked();
            if (action == MotionEvent.ACTION_DOWN) {
                startHold();
                return true;
            }
            if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
                cancelHold();
                return true;
            }
            return true;
        });

        emergencyButton.setOnClickListener(view -> useEmergency());
        backButton.setOnClickListener(view -> returnToMonolith());
        homeButton.setOnClickListener(view -> goHome());
    }

    private void refreshEmergencyLabel() {
        int left = MonolithIntents.getEmergencyLeft(this);
        if (left <= 0) {
            emergencyButton.setText(labels.optString("blockedEmergencyNone", "No emergency unlocks left"));
            emergencyButton.setEnabled(false);
            emergencyButton.setAlpha(0.45f);
        } else {
            String template = labels.optString("blockedEmergency", "Emergency unlock ({count} left)");
            emergencyButton.setText(template.replace("{count}", String.valueOf(left)));
            emergencyButton.setEnabled(true);
            emergencyButton.setAlpha(1f);
        }
    }

    private void startHold() {
        if (holdCompleted || holdAnimator != null) return;
        holdLabel.setText(labels.optString("blockedUnlocking", "Keep holding…"));
        final int parentWidth = Math.max(1, holdButton.getWidth());
        holdAnimator = ValueAnimator.ofFloat(0f, 1f);
        holdAnimator.setDuration(holdMs);
        holdAnimator.setInterpolator(new LinearInterpolator());
        holdAnimator.addUpdateListener(animation -> {
            float fraction = (float) animation.getAnimatedValue();
            FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) holdFill.getLayoutParams();
            params.width = Math.max(0, (int) (parentWidth * fraction));
            holdFill.setLayoutParams(params);
        });
        holdAnimator.addListener(new AnimatorListenerAdapter() {
            private boolean cancelled = false;

            @Override
            public void onAnimationCancel(Animator animation) {
                cancelled = true;
            }

            @Override
            public void onAnimationEnd(Animator animation) {
                holdAnimator = null;
                if (cancelled) return;
                holdCompleted = true;
                holdLabel.setText(labels.optString("blockedUnlocked", "Unlocked — returning to MONOLITH"));
                handler.postDelayed(BlockOverlayActivity.this::returnToMonolith, 260L);
            }
        });
        holdAnimator.start();
    }

    private void cancelHold() {
        if (holdCompleted) return;
        if (holdAnimator != null) {
            holdAnimator.cancel();
            holdAnimator = null;
        }
        FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) holdFill.getLayoutParams();
        params.width = 0;
        holdFill.setLayoutParams(params);
        holdLabel.setText(labels.optString("blockedHold", "Hold to unlock"));
    }

    private void useEmergency() {
        long now = System.currentTimeMillis();
        if (now < emergencyUntil) return;
        if (MonolithIntents.useEmergencyUnlock(this)) {
            emergencyUntil = now + 900L;
            String template = labels.optString("blockedGrace", "Emergency grace: {minutes} min");
            String message = template.replace("{minutes}", String.valueOf(GRACE_MINUTES));
            Toast.makeText(this, message, Toast.LENGTH_LONG).show();
            holdCompleted = false;
            finish();
        } else {
            refreshEmergencyLabel();
        }
    }

    private void returnToMonolith() {
        Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (launch != null) {
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            try {
                startActivity(launch);
            } catch (Exception ignored) {}
        }
        finish();
    }

    private void goHome() {
        Intent home = new Intent(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_HOME)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(home);
        } catch (Exception ignored) {}
        finish();
    }

    @Override
    protected void onResume() {
        super.onResume();
        isShowing = true;
        if (!MonolithIntents.shouldBlockPackage(this, blockedPackage)) {
            finish();
            return;
        }
        refreshEmergencyLabel();
        handler.removeCallbacks(sessionWatch);
        handler.postDelayed(sessionWatch, 1000L);
    }

    @Override
    protected void onPause() {
        isShowing = false;
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        isShowing = false;
        handler.removeCallbacks(sessionWatch);
        if (holdAnimator != null) {
            holdAnimator.cancel();
            holdAnimator = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        goHome();
    }
}
