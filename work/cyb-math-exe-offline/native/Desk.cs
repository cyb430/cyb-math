using System;
using System.IO;
using System.Text;
using System.Windows;
using System.Windows.Media;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Collections.Generic;
using System.Linq;

internal class Desk : Window {
    readonly TextBox input = new TextBox(), output = new TextBox(), filter = new TextBox();
    readonly StackPanel records = new StackPanel(), tools = new StackPanel();
    readonly List<string> recent = new List<string>();
    readonly Brush ink = BrushOf("#183440"), accent = BrushOf("#09695F"), soft = BrushOf("#EAF1F3");
    readonly string folder;
    readonly int language;
    readonly Button pin, copy, reuse;
    string value="";
    readonly string[] hosts = "main tools plotter complex equation geometry algebra linear 3d theory sequence latex fourier".Split(' ');
    static Brush BrushOf(string color) { return (Brush)new BrushConverter().ConvertFromString(color); }
    string T(string a,string b,string c) { return language==2?c:language==1?b:a; }
    static void Send(string msg) { Console.WriteLine(msg); Console.Out.Flush(); }
    static TextBlock Text(string s,double size) {
        return new TextBlock {Text=s,FontSize=size,Margin=new Thickness(4,6,4,7),TextWrapping=TextWrapping.Wrap};
    }
    Button Btn(string caption,Action call,bool primary=false) {
        Button b=new Button {Content=caption,Padding=new Thickness(8,6,8,6),Margin=new Thickness(3),MinHeight=36,
            Background=primary?accent:soft,Foreground=primary?Brushes.White:ink,BorderThickness=new Thickness(0),Cursor=Cursors.Hand};
        b.Click+=delegate { call(); };
        return b;
    }
    static new void Top(DockPanel parent,UIElement item) { DockPanel.SetDock(item,Dock.Top);parent.Children.Add(item); }
    static ScrollViewer Scroll(UIElement item) {return new ScrollViewer{Content=item,VerticalScrollBarVisibility=ScrollBarVisibility.Auto};}
    void Choose(string host) { Send(host); }
    void FillTools() {
        string[] captions=T("工具总览|数学实用工具|函数绘图|复变函数|方程求解|几何画板|代数|线性代数|三维绘图|数论|数列|LaTeX 编辑器|傅里叶",
            "工具總覽|數學實用工具|函數繪圖|複變函數|方程求解|幾何畫板|代數|線性代數|三維繪圖|數論|數列|LaTeX 編輯器|傅里葉",
            "All tools|Quick Math|Function Plotter|Complex Functions|Equations|Geometry|Algebra|Linear Algebra|3D Plotter|Number Theory|Sequences|LaTeX|Fourier").Split('|');
        tools.Children.Clear();
        for(int j=0;j<hosts.Length;j++) {
            string host=hosts[j];
            if((captions[j]+" "+host).IndexOf(filter.Text.Trim(),StringComparison.OrdinalIgnoreCase)<0)continue;
            Button b=Btn(captions[j],delegate { Choose(host); });
            b.HorizontalContentAlignment=HorizontalAlignment.Left;
            tools.Children.Add(b);
        }
    }
    void Store() {
        try {
            Directory.CreateDirectory(folder);
            string[] lines = new string[]{input.Text}.Concat(recent).Select(s=>Convert.ToBase64String(Encoding.UTF8.GetBytes(s))).ToArray();
            File.WriteAllLines(Path.Combine(folder,"quick-history.txt"),lines);
        } catch(IOException) {} catch(UnauthorizedAccessException) {}
    }
    void History() {
        records.Children.Clear();
        foreach(string item in recent) {
            string expr=item;
            Button b=Btn(item.Length>48 ? item.Substring(0,48)+"…" : item,delegate { Set(expr); Calculate(); });
            b.HorizontalContentAlignment=HorizontalAlignment.Left;b.ToolTip=item;
            records.Children.Add(b);
        }
    }
    void Set(string s) {input.Text=s;input.Focus();input.CaretIndex=s.Length;}
    void Press(string k) {
        if(k=="="){ Calculate();return; }
        if(k=="AC"){Set("");return;}
        int pos=input.SelectionStart, len=input.SelectionLength;
        if(k=="⌫") { if(len==0 && pos>0) { pos--;len=1; } k=""; }
        if(input.Text.Length-len+k.Length>1024)return;
        input.Select(pos,len);input.SelectedText=k;input.Focus();input.CaretIndex=pos+k.Length;
    }
    void Calculate() {
        try {
            value=Exact.Compute(input.Text);
            output.Text=value;
            copy.IsEnabled=true; reuse.IsEnabled=!value.Contains("Σ");
            recent.Remove(input.Text);recent.Insert(0,input.Text);
            if(recent.Count>12)recent.RemoveAt(12);
            History();Store();
        } catch(ArgumentException ex) {
            copy.IsEnabled=reuse.IsEnabled=false;
            output.Text=ex.Message=="zero"?T("除数不能为零","除數不能為零","Division by zero"):
                ex.Message=="limit"?T("请缩短输入，指数应为 ±64 内整数","請縮短輸入，指數應為 ±64 內整數","Shorten input or use an integer exponent within ±64"):
                T("请检查数字、括号与运算符","請檢查數字、括號與運算符","Check numbers, parentheses and operators");
        }
    }
    void Copy() {
        if(!copy.IsEnabled)return;
        try { Clipboard.SetDataObject(value,true); }
        catch(System.Runtime.InteropServices.COMException) {output.SelectAll();output.Focus();}
    }
    void Pin() { Topmost=!Topmost;pin.Content=Topmost?T("取消置顶","取消置頂","Unpin"):T("置顶","置頂","Pin"); }
    Desk(string dir,string lang) {
        folder=dir; language=lang=="zh-Hant"?1:lang=="en"?2:0;
        Title="CYB Math  ·  "+T("精确计算","精確計算","Exact calculation");
        Width=Math.Min(1040,SystemParameters.WorkArea.Width*0.92);
        Height=Math.Min(740,SystemParameters.WorkArea.Height*0.92);
        MinWidth=380;MinHeight=380;WindowStartupLocation=WindowStartupLocation.CenterScreen;
        FontFamily=new FontFamily("Segoe UI, Microsoft YaHei UI");FontSize=15;Foreground=ink;Background=Brushes.White;
        UseLayoutRounding=true;
        DockPanel root=new DockPanel{Margin=new Thickness(16)};
        Content=root;
        DockPanel left=new DockPanel{Width=215,Margin=new Thickness(0,0,16,0)};
        DockPanel.SetDock(left,Dock.Left);root.Children.Add(left);
        Top(left,Text("CYB Math",24));
        Top(left,Btn(T("继续上次工具","繼續上次工具","Resume last tool"),delegate{Choose("resume");},true));
        Top(left,Text(T("搜索工具  Ctrl+F","搜尋工具  Ctrl+F","Find tools  Ctrl+F"),14));
        filter.Padding=new Thickness(6);filter.Margin=new Thickness(3);Top(left,filter);
        filter.TextChanged+=delegate {FillTools();};
        filter.KeyDown+=delegate(object sender,KeyEventArgs e){if(e.Key==Key.Enter && tools.Children.Count>0)((Button)tools.Children[0]).RaiseEvent(new RoutedEventArgs(Button.ClickEvent));};
        FillTools();left.Children.Add(Scroll(tools));
        DockPanel right=new DockPanel{Width=218,Margin=new Thickness(16,0,0,0)};
        DockPanel.SetDock(right,Dock.Right);root.Children.Add(right);
        Top(right,Text(T("最近计算","最近計算","Recent"),20));
        Top(right,Btn(T("清空记录","清空記錄","Clear history"),delegate {
            if(MessageBox.Show(this,T("清除计算历史？","清除計算歷史？","Clear history?"),Title,MessageBoxButton.OKCancel)==MessageBoxResult.OK){recent.Clear();History();Store();}
        }));
        right.Children.Add(Scroll(records));
        StackPanel main=new StackPanel{MaxWidth=660};
        root.Children.Add(Scroll(main));
        DockPanel header=new DockPanel();
        pin=Btn(T("置顶","置頂","Pin"),Pin);
        DockPanel.SetDock(pin,Dock.Right);header.Children.Add(pin);
        Button expand=Btn(T("工具","工具","Tools"),delegate{ Width=Math.Max(Width,805);filter.Focus(); });
        DockPanel.SetDock(expand,Dock.Right);header.Children.Add(expand);
        header.Children.Add(Text(T("精确计算","精確計算","Exact calculation"),22));
        main.Children.Add(header);
        main.Children.Add(Text(T("分数和小数可混算，用逗号分隔多项可统计。","分數和小數可混算，用逗號分隔多項可統計。","Mix fractions and decimals. Separate values with commas for statistics."),14));
        input.FontSize=24;input.Padding=new Thickness(10);input.MaxLength=1024;input.Margin=new Thickness(3);
        input.HorizontalScrollBarVisibility=ScrollBarVisibility.Auto;
        input.TextChanged+=delegate { output.Text="";reuse.IsEnabled=copy.IsEnabled=false; };
        input.KeyDown+=delegate(object sender,KeyEventArgs e){if(e.Key==Key.Enter){Calculate();e.Handled=true;}};
        main.Children.Add(input);
        output.FontSize=19;output.Padding=new Thickness(8);output.BorderThickness=new Thickness(0);
        output.TextWrapping=TextWrapping.Wrap;output.IsReadOnly=true;output.Foreground=accent;output.MinHeight=54;
        main.Children.Add(output);
        UniformGrid bar=new UniformGrid{Columns=2};
        reuse=Btn(T("接着算","接著算","Reuse"),delegate{Set("("+value+")");});reuse.IsEnabled=false;
        copy=Btn(T("复制  Ctrl+Shift+C","複製  Ctrl+Shift+C","Copy  Ctrl+Shift+C"),Copy);copy.IsEnabled=false;
        bar.Children.Add(reuse);bar.Children.Add(copy);main.Children.Add(bar);
        foreach(string line in new[]{"7 8 9 ÷ ⌫","4 5 6 × (","1 2 3 - )","0 . , + ^","% AC ="}) {
            UniformGrid grid=new UniformGrid{Rows=1};
            foreach(string key in line.Split(' ')) {
                string k=key;
                Button b=Btn(k,delegate{Press(k);},k=="=");b.FontSize=21;b.MinHeight=50;grid.Children.Add(b);
            }
            main.Children.Add(grid);
        }
        main.Children.Add(Text(T("回车计算  ·  Ctrl+L 选中输入  ·  F9 计算","Enter 計算  ·  Ctrl+L 選取輸入  ·  F9 計算","Enter or F9 to evaluate  ·  Ctrl+L to select input"),13));
        SizeChanged+=delegate {
            left.Visibility=ActualWidth>=760?Visibility.Visible:Visibility.Collapsed;
            expand.Visibility=ActualWidth<760?Visibility.Visible:Visibility.Collapsed;
            right.Visibility=ActualWidth>=955?Visibility.Visible:Visibility.Collapsed;
        };
        PreviewKeyDown+=delegate(object sender,KeyEventArgs e){
            if(e.Key==Key.F9)Calculate();
            else if(e.Key==Key.L && Keyboard.Modifiers==ModifierKeys.Control){input.Focus();input.SelectAll();}
            else if(e.Key==Key.F && Keyboard.Modifiers==ModifierKeys.Control){Width=Math.Max(Width,805);filter.Focus();filter.SelectAll();}
            else if(e.Key==Key.C && Keyboard.Modifiers==(ModifierKeys.Control|ModifierKeys.Shift))Copy();
            else return;
            e.Handled=true;
        };
        try {
            string[] data=File.ReadAllLines(Path.Combine(folder,"quick-history.txt")).Take(13).Select(x=>Encoding.UTF8.GetString(Convert.FromBase64String(x))).ToArray();
            if(data.Length>0)Set(data[0]);recent.AddRange(data.Skip(1));History();
        } catch(IOException) {} catch(FormatException) {} catch(UnauthorizedAccessException) {}
        Loaded+=delegate {input.Focus();};
        Closing+=delegate {Store();};
    }
    [STAThread]
    public static int Main(string[] args) {
        if(args.Length<2)return 1;
        Desk desk=new Desk(args[0],args[1]);
        if(args.Length>2 && args[2]=="--test") {
            desk.Show();
            desk.Set("1/3+0.25");desk.Calculate();
            if(desk.output.Text!="7/12")return 2;
            desk.reuse.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));desk.Press("×");desk.Press("3");desk.Press("=");
            if(desk.output.Text!="7/4")return 3;
            desk.filter.Text="linear";if(desk.tools.Children.Count!=1)return 4;
            desk.Pin();desk.Close();
            return new Desk(args[0],args[1]).recent.First()=="(7/12)×3"?0:5;
        }
        var listener=new System.Threading.Thread(delegate() {
            string line;
            while((line=Console.ReadLine())!=null) {
                if(line=="close")break;
                if(line=="activate")desk.Dispatcher.BeginInvoke(new Action(delegate {
                    if(desk.WindowState==WindowState.Minimized)desk.WindowState=WindowState.Normal;
                    desk.Activate();
                }));
            }
            desk.Dispatcher.BeginInvoke(new Action(desk.Close));
        });
        listener.IsBackground=true;listener.Start();
        new Application().Run(desk);return 0;
    }
}
