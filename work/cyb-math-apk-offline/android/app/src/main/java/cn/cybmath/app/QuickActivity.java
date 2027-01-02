package cn.cybmath.app;

import android.content.*;
import android.content.ClipboardManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.*;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.*;
import java.util.ArrayList;
import org.json.JSONArray;

// Deliberately independent of Capacitor, its WebView and the HTML tool lifecycle.
public class QuickActivity extends AppCompatActivity {
    private SharedPreferences store;
    private final ArrayList<String> recent = new ArrayList<>();
    private EditText input;
    private TextView result;
    private LinearLayout actions, rail, history;
    private String language;
    private int ink, panel, muted, accent, canvas;
    private int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
    private int lang() { return language.equals("en") ? 2 : language.equals("zh-Hant") ? 1 : 0; }
    private String tr(String a,String b,String c) { return lang()==0 ? a : lang()==1 ? b : c; }
    private LinearLayout row(boolean vertical) {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(vertical ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
        v.setGravity(Gravity.CENTER_VERTICAL);
        return v;
    }
    private TextView label(String title, int size, int color) {
        TextView v = new TextView(this);
        v.setText(title); v.setTextSize(size); v.setTextColor(color);
        v.setPadding(dp(5),dp(7),dp(5),dp(7)); return v;
    }
    private Button button(String title, boolean primary, Runnable run) {
        Button v = new Button(this);
        v.setText(title); v.setTextSize(15); v.setAllCaps(false); v.setMinWidth(0); v.setMinimumWidth(0);
        v.setTextColor(primary ? Color.WHITE : ink); v.setPadding(dp(3),0,dp(3),0);
        GradientDrawable shape = new GradientDrawable();
        shape.setCornerRadius(dp(13)); shape.setColor(primary ? accent : panel);
        v.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x334a9d90),shape,null));
        v.setOnClickListener(view -> run.run()); return v;
    }
    private void add(LinearLayout bar, View v, float weight) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0,-2,weight);
        p.setMargins(dp(3),dp(3),dp(3),dp(3)); v.setMinimumHeight(dp(48)); bar.addView(v,p);
    }
    private ScrollView scroll(LinearLayout body) {
        ScrollView view = new ScrollView(this); view.addView(body); return view;
    }
    private void update(String text) { input.setText(text); input.setSelection(input.length()); }
    private void press(String key) {
        if (key.equals("=")) { calculate(); return; }
        if (key.equals("AC")) { update(""); return; }
        int a = Math.max(0,Math.min(input.getSelectionStart(),input.getSelectionEnd()));
        int b = Math.max(a, Math.max(input.getSelectionStart(),input.getSelectionEnd()));
        if (key.equals("⌫") && a==b && a>0) a--;
        input.getText().replace(a,b,key.equals("⌫") ? "" : key);
    }
    private void calculate() {
        String text = input.getText().toString().trim();
        try {
            String answer = Exact.compute(text);
            result.setTextColor(ink); result.setText(answer); result.setVisibility(View.VISIBLE);
            actions.setVisibility(View.VISIBLE);
            actions.getChildAt(0).setVisibility(answer.contains("Σ") ? View.GONE : View.VISIBLE);
            recent.remove(text); recent.add(0,text);
            if (recent.size()>12) recent.remove(12);
            saveHistory();
        } catch(IllegalArgumentException ex) {
            result.setTextColor(muted);
            result.setText("zero".equals(ex.getMessage()) ? tr("除数不能为零","除數不能為零","Division by zero") :
                "limit".equals(ex.getMessage()) ? tr("请缩短输入，指数为 ±64 内整数","請縮短輸入，指數為 ±64 內整數","Shorten input or use an integer exponent within ±64") :
                tr("请检查数字、括号与运算符","請檢查數字、括號與運算符","Check numbers, parentheses and operators"));
            result.setVisibility(View.VISIBLE); actions.setVisibility(View.GONE);
        }
    }
    private void saveHistory() {
        store.edit().putString("quickHistory",new JSONArray(recent).toString()).apply();
        drawHistory();
    }
    private void drawHistory() {
        history.removeAllViews();
        if (recent.isEmpty()) return;
        LinearLayout bar = row(false);
        add(bar,label(tr("最近计算","最近計算","History"),17,ink),2);
        add(bar,button(tr("清空","清空","Clear"),false,()->new AlertDialog.Builder(this)
            .setMessage(tr("清除计算历史？","清除計算歷史？","Clear history?"))
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{ recent.clear(); saveHistory(); }).show()),1);
        history.addView(bar);
        for (String item:recent) {
            Button v = button(item,false,()->{ update(item); calculate(); });
            v.setMaxLines(2); v.setEllipsize(TextUtils.TruncateAt.END);
            v.setGravity(Gravity.START|Gravity.CENTER_VERTICAL); v.setPadding(dp(12),0,dp(12),0);
            history.addView(v,new LinearLayout.LayoutParams(-1,dp(50)));
        }
    }
    private void open(int i) {
        Intent intent = new Intent(this,MainActivity.class);
        if(i>=0) intent.putExtra("tool",NativeShell.fileAt(i));
        startActivity(intent);
    }
    private String[] titles() { return NativeShell.titles(lang()); }
    private void choose() {
        new AlertDialog.Builder(this).setTitle(tr("数学工具","數學工具","Math tools"))
            .setItems(titles(),(d,index)->open(index)).show();
    }
    @Override protected void onResume() {
        super.onResume();
        if (!language.equals(store.getString("language",language))) recreate();
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        store = getSharedPreferences("cyb-app",MODE_PRIVATE);
        language = store.getString("language","zh-Hans");
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        ink = dark ? 0xffedf5f7 : 0xff152d36; panel = dark ? 0xff26343a : Color.WHITE;
        muted = dark ? 0xffb4c7cd : 0xff465f69; accent = 0xff086a60; canvas = dark ? 0xff142129 : 0xffeff4f5;
        try {
            JSONArray all = new JSONArray(store.getString("quickHistory","[]"));
            for(int i=0;i<Math.min(12,all.length());i++) recent.add(all.getString(i));
        } catch (Exception ignored) {}
        LinearLayout frame = row(false); frame.setBackgroundColor(canvas);
        frame.setGravity(Gravity.TOP|Gravity.CENTER_HORIZONTAL);
        setContentView(frame);
        WindowCompat.setDecorFitsSystemWindows(getWindow(),false);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(),frame);
        bars.setAppearanceLightStatusBars(!dark); bars.setAppearanceLightNavigationBars(!dark);
        ViewCompat.setOnApplyWindowInsetsListener(frame,(v,insets)->{
            androidx.core.graphics.Insets box = insets.getInsets(WindowInsetsCompat.Type.systemBars()|WindowInsetsCompat.Type.displayCutout());
            v.setPadding(box.left,box.top,box.right,box.bottom); return insets;
        });
        LinearLayout body = row(true); body.setPadding(dp(12),dp(6),dp(12),dp(18));
        LinearLayout head = row(false);
        add(head,label("CYB Math",21,ink),2.5f);
        add(head,button(tr("工具","工具","Tools"),false,this::choose),1.4f);
        add(head,button(tr("语言","語言","Lang"),false,()->new AlertDialog.Builder(this)
            .setItems(new String[]{"简体中文","繁體中文","English"},(dialog,index)->{
                store.edit().putString("language",new String[]{"zh-Hans","zh-Hant","en"}[index]).apply(); recreate();
            }).show()),1.2f);
        body.addView(head);
        body.addView(label(tr("精确计算","精確計算","Exact calculation"),24,ink));
        body.addView(label(tr("分数和小数可混算。用逗号分隔多项，自动统计。","分數和小數可混算。用逗號分隔多項，自動統計。","Use fractions and decimals. Separate values with commas for statistics."),14,muted));
        input = new EditText(this); input.setTextSize(23); input.setTextColor(ink); input.setHintTextColor(muted);
        input.setHint("1/3 + 0.25"); input.setSingleLine(true); input.setMinHeight(dp(54));
        input.setContentDescription(tr("输入算式","輸入算式","Expression"));
        input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(1024)});
        input.setOnEditorActionListener((v,id,event)->{
            if(id==EditorInfo.IME_ACTION_DONE || event!=null && event.getKeyCode()==KeyEvent.KEYCODE_ENTER && event.getAction()==KeyEvent.ACTION_DOWN) {
                calculate(); return true;
            }
            return false;
        });
        body.addView(input); result = label("",20,ink); result.setTextIsSelectable(true);
        result.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        body.addView(result); result.setVisibility(View.GONE);
        actions = row(false);
        add(actions,button(tr("接着算","接著算","Reuse"),false,()->update("("+result.getText()+")")),1);
        add(actions,button(tr("复制","複製","Copy"),false,()->getSystemService(ClipboardManager.class)
            .setPrimaryClip(ClipData.newPlainText("CYB Math",result.getText()))),1);
        add(actions,button(tr("分享","分享","Share"),false,()->startActivity(Intent.createChooser(
            new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,input.getText()+"\n= "+result.getText()),"CYB Math"))),1);
        body.addView(actions); actions.setVisibility(View.GONE);
        input.addTextChangedListener(new TextWatcher(){
            public void beforeTextChanged(CharSequence s,int a,int b,int c){}
            public void onTextChanged(CharSequence s,int a,int b,int c){}
            public void afterTextChanged(Editable value) {
                result.setVisibility(View.GONE); actions.setVisibility(View.GONE);
                store.edit().putString("quickInput", value.toString()).apply();
            }
        });
        update(store.getString("quickInput",""));
        for (String line : new String[]{"7 8 9 ÷ ⌫","4 5 6 × (","1 2 3 - )","0 . , + ^","% AC ="}) {
            LinearLayout keys = row(false);
            for (String key:line.split(" ")) {
                Button k = button(key,key.equals("="),()->press(key)); k.setTextSize(21);
                if(key.equals("⌫")) k.setContentDescription(tr("退格","退格","Backspace"));
                add(keys,k,key.equals("=") ? 3 : 1);
            }
            body.addView(keys);
        }
        LinearLayout links = row(false);
        add(links,button(tr("继续上次工具","繼續上次工具","Resume last tool"),false,()->open(-1)),1);
        add(links,button(tr("全部数学工具","全部數學工具","All math tools"),true,this::choose),1);
        body.addView(links);
        history = row(true); body.addView(history); drawHistory();
        rail = row(true); rail.setPadding(dp(10),dp(10),dp(10),dp(15));
        String[] names = titles();
        for(int j=0;j<names.length;j++) {
            int id=j;
            rail.addView(button(names[j],false,()->open(id)),new LinearLayout.LayoutParams(-1,dp(50)));
        }
        ScrollView list = scroll(rail); ScrollView calculator = scroll(body);
        frame.addView(list,new LinearLayout.LayoutParams(dp(240),-1));
        frame.addView(calculator,new LinearLayout.LayoutParams(-1,-1));
        frame.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
            int width = r-l-v.getPaddingLeft()-v.getPaddingRight();
            boolean wide = width>=dp(720);
            list.setVisibility(wide?View.VISIBLE:View.GONE);
            int target = Math.min(dp(660),width-(wide?dp(240):0));
            if(target>0 && calculator.getLayoutParams().width!=target) {
                calculator.getLayoutParams().width=target; calculator.post(calculator::requestLayout);
            }
        });
    }
}
