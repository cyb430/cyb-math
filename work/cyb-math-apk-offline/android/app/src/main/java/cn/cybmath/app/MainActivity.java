package cn.cybmath.app;

import android.os.Bundle;
import android.view.KeyEvent;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private NativeShell shell;
    private boolean paused;
    NativeShell nativeShell() { return shell; }
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FileSaverPlugin.class);
        registerPlugin(AppHostPlugin.class);
        super.onCreate(savedInstanceState);
        shell = new NativeShell(this);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                shell.back();
            }
        });
    }
    @Override public boolean dispatchKeyShortcutEvent(KeyEvent event) {
        if (shell != null && event.getAction() == KeyEvent.ACTION_DOWN && event.hasModifiers(KeyEvent.META_CTRL_ON)) {
            switch (event.getKeyCode()) {
                case KeyEvent.KEYCODE_J: shell.evaluate("window.CYBStudio?.toggle()"); return true;
                case KeyEvent.KEYCODE_K: shell.evaluate("window.CYBStudio?.cases()"); return true;
                case KeyEvent.KEYCODE_S: shell.evaluate("window.CYBApp?.saveProject()"); return true;
                default: break;
            }
        }
        return super.dispatchKeyShortcutEvent(event);
    }
    @Override public void onPause() {
        paused = true;
        super.onPause();
        if (getBridge() != null) {
            if (shell != null) shell.persist(() -> { if (paused && !isDestroyed() && getBridge() != null) { getBridge().getWebView().onPause(); getBridge().getWebView().pauseTimers(); } });
            else { getBridge().getWebView().onPause(); getBridge().getWebView().pauseTimers(); }
        }
    }
    @Override public void onResume() { super.onResume(); paused = false; if (getBridge() != null) { getBridge().getWebView().onResume(); getBridge().getWebView().resumeTimers(); } }
    @Override public void onDestroy() { if (shell != null) shell.destroy(); super.onDestroy(); }
}
