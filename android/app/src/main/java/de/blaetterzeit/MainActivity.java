package de.blaetterzeit;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Eigene Plugins vor super.onCreate registrieren (Capacitor-Vorgabe). REQ-122: Logo-Wechsel,
        // REQ-129: Cover in Galerie speichern.
        registerPlugin(AppLogoPlugin.class);
        registerPlugin(CoverGaleriePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
