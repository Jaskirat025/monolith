package app.monolith;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(MonolithNativePlugin.class);
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null) {
            MonolithIntents.captureIntent(this, getIntent());
        }
        EdgeToEdge.enable(this);
    }
}
