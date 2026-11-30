package de.blaetterzeit;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;
import java.util.List;

/**
 * REQ-122: Wechsel des Launcher-Icons. Je Logo gibt es im Manifest ein activity-alias auf MainActivity
 * (".LogoHerbst" ist im Manifest aktiv, alle anderen deaktiviert). Das Plugin schaltet genau einen Alias ein
 * und alle übrigen aus. App-ID und Signatur bleiben unverändert.
 *
 * JS-Name "AppLogo" (src/profil/logoWechsel.ts). Neue Logos: Alias hier, im Manifest und in src/profil/logos.ts.
 */
@CapacitorPlugin(name = "AppLogo")
public class AppLogoPlugin extends Plugin {

    /** Alle Aliase in der Reihenfolge der Logo-Liste; der erste ist der Manifest-Standard (Herbst). */
    static final List<String> ALIASE = Arrays.asList("LogoHerbst", "LogoWinter");
    static final String STANDARD = "LogoHerbst";

    private ComponentName komponente(String alias) {
        // Aliase liegen im Namespace der App (de.blaetterzeit), registriert unter der App-ID.
        return new ComponentName(getContext().getPackageName(), MainActivity.class.getPackage().getName() + "." + alias);
    }

    /** Setzt das aktive Logo: { alias: "LogoWinter" }. Erst den neuen Alias ein-, dann die übrigen ausschalten. */
    @PluginMethod
    public void setzen(PluginCall call) {
        String alias = call.getString("alias");
        if (alias == null || !ALIASE.contains(alias)) {
            call.reject("Unbekanntes Logo: " + alias);
            return;
        }
        try {
            PackageManager pm = getContext().getPackageManager();
            pm.setComponentEnabledSetting(komponente(alias), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String anderer : ALIASE) {
                if (anderer.equals(alias)) continue;
                pm.setComponentEnabledSetting(komponente(anderer), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Logo nicht umgestellt: " + e.getMessage(), e);
        }
    }

    /** Liefert den aktiven Alias: { alias: "LogoHerbst" }. */
    @PluginMethod
    public void aktiv(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            // Ausdrücklich eingeschalteter Alias zuerst; sonst gilt der Manifest-Standard (Herbst).
            String ergebnis = STANDARD;
            for (String alias : ALIASE) {
                if (pm.getComponentEnabledSetting(komponente(alias)) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
                    ergebnis = alias;
                    break;
                }
            }
            JSObject ret = new JSObject();
            ret.put("alias", ergebnis);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Aktives Logo nicht lesbar: " + e.getMessage(), e);
        }
    }
}
