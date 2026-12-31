# The app only uses framework WebView APIs plus androidx.webkit; no reflection.
# The microphone and vibration bridge (window.LCAndroid) is called by name.
-keepclassmembers class com.syazwi.littlecreature.MainActivity$GameBridge {
    @android.webkit.JavascriptInterface <methods>;
}
