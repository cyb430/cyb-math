import { webview } from '@kit.ArkWeb';
import { compute } from '../model/Exact';
import { common } from '@kit.AbilityKit';
import { promptAction, KeyboardAvoidMode as UIKitKeyboardAvoidMode } from '@kit.ArkUI';
import { TOOLS, MathTool, toolLabel, translate } from '../model/Tools';
import { NativeBridge, MathKey, EditorState, PageState, UpdateInfo } from '../model/NativeBridge';

@Entry
@Component
struct Index {
  @State private current: string = '';
  @State private expression: string = '';
  @State private result: string = '';
  @State private records: string[] = [];
  @State private quick: boolean = true;
  @State private recent: string = '';
  private inputController: TextInputController = new TextInputController();
  private caret: number = 0;
  private end: number = 0;
  @State private language: string = 'zh-Hans';
  @State private dark: boolean = false;
  @State private screenWidth: number = 390;
  @State private toolsVisible: boolean = true;
  @State private studioActive: boolean = false;
  @State private compactRail: boolean = false;
  @State private query: string = '';
  @State private keys: MathKey[] = [];
  @State private favorites: string[] = [];
  @State private automatic: boolean = true;
  @StorageLink('cybActive') @Watch('activeChanged') private active: boolean = true;
  private controller: webview.WebviewController = new webview.WebviewController();
  private bridge: NativeBridge = new NativeBridge(this.controller);
  private pendingFile: string = '';
  private initialized: boolean = false;
  private pageReady: boolean = false;

  aboutToAppear(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.getUIContext().setKeyboardAvoidMode(UIKitKeyboardAvoidMode.RESIZE);
    this.bridge.initialize(getContext(this) as common.UIAbilityContext);
    this.language = this.bridge.get('language', 'zh-Hans');
    this.automatic = this.bridge.get('automaticUpdates', 'true') !== 'false';
    this.favorites = this.bridge.get('favorites', '').split(',').filter(value => value.length > 0);
    this.bridge.editorChanged = (state: EditorState): void => { this.keys = state.active ? state.keys : []; };
    this.bridge.pageChanged = (state: PageState): void => {
      this.language = state.language; this.dark = state.dark; this.current = state.site;
      this.studioActive = state.studio;
      this.toolsVisible = false; this.pageReady = true;
    };
    this.bridge.navigate = (file: string): void => { this.openFile(file); };
    this.bridge.notify = (message: string): void => { promptAction.showToast({ message: message, duration: 3000 }); };
    this.bridge.updateFound = (info: UpdateInfo): void => {
      AlertDialog.show({ title: this.t('发现新版本', '發現新版本', 'Update available'), message: '2.0.0 → ' + info.version,
        buttons: [{ value: this.t('前往下载', '前往下載', 'Download'), action: () => this.bridge.openRelease(info.tag) },
          { value: this.t('稍后', '稍後', 'Later'), action: () => {} },
          { value: this.t('忽略此版本', '忽略此版本', 'Ignore version'), action: () => this.bridge.put('ignoredVersion', info.version) }] });
    };
    this.bridge.checkUpdates(false);
    this.compactRail = this.bridge.get('compactRail', 'false') === 'true';
    const last = TOOLS.find(tool => tool.site === this.bridge.get('lastSite', ''));
    if (last) this.recent = last.file;
    this.expression = this.bridge.get('quickInput', '');
    this.caret = this.end = this.expression.length;
    try { this.records = JSON.parse(this.bridge.get('quickHistory', '[]')) as string[]; } catch (_) {}
  }
  private t(hans: string, hant: string, english: string): string { return translate(this.language, hans, hant, english); }
  private foreground(): string { return this.dark ? '#EBEDF0' : '#1C1E22'; }
  private shellBackground(): string { return this.dark ? '#1F2125' : '#F7F8FA'; }
  private filtered(): MathTool[] {
    const query = this.query.trim().toLowerCase();
    return TOOLS.filter(tool => (tool.hans + tool.hant + tool.english + tool.terms).toLowerCase().includes(query)).sort((a, b) => Number(this.favorites.includes(b.site)) - Number(this.favorites.includes(a.site)));
  }
  private label(): string { const tool = TOOLS.find(item => item.site === this.current); return tool ? toolLabel(tool, this.language) : 'CYB Math'; }
  private openFile(file: string): void {
    const tool = TOOLS.find(item => item.file === file); if (!tool) return;
    this.quick = false;
    this.toolsVisible = false;
    this.recent = file;
    this.keys = [];
    if (!this.current) { this.current = tool.site; this.pendingFile = file; this.toolsVisible = false; }
    else this.bridge.run('window.CYBHarmony.navigate(' + JSON.stringify(file) + ',' + JSON.stringify(this.language) + ')');
  }
  private openProject(): void {
    AlertDialog.show({ message: this.t('打开项目将替换当前输入，是否继续？', '開啟專案將取代目前輸入，是否繼續？', 'Opening a project replaces the current inputs. Continue?'),
      primaryButton: { value: this.t('取消', '取消', 'Cancel'), action: () => {} },
      secondaryButton: { value: this.t('打开', '開啟', 'Open'), action: () => this.bridge.run('window.CYBHarmony.openProject()') } });
  }
  private activeChanged(): void {
    if (!this.pageReady) return;
    if (this.active) this.controller.onActive();
    else { this.bridge.run('window.CYBHarmony.persist()'); this.controller.onInactive(); }
  }
  onBackPress(): boolean {
    if (this.quick && this.current) { this.quick = false; return true; }
    if (this.quick) return false;
    if (this.keys.length > 0) { this.keys = []; this.bridge.run('window.CYBEditor.blur()'); return true; }
    if (this.toolsVisible && this.current) { this.toolsVisible = false; return true; }
    if (this.studioActive) { this.bridge.run('window.CYBStudio.back()'); return true; }
    if (this.current && this.controller.accessBackward()) { this.controller.backward(); return true; }
    this.showQuick();
    return true;
  }
  private showQuick(): void {
    if (this.current && this.pageReady) this.bridge.run('window.CYBEditor.blur();window.CYBHarmony.persist()');
    this.keys = [];
    this.quick = true;
    this.toolsVisible = false;
  }
  private changeInput(value: string): void {
    this.expression = value;
    this.result = '';
    this.bridge.put('quickInput', value);
    this.caret = this.end = value.length;
  }
  private insertKey(key: string): void {
    let start = Math.min(this.caret, this.end);
    const finish = Math.max(this.caret, this.end);
    if (key === '⌫' && start === finish) start = Math.max(0,start-1);
    const value = key === '⌫' ? '' : key;
    const text = this.expression.slice(0,start) + value + this.expression.slice(finish);
    if (text.length > 1024) return;
    this.changeInput(text);
    this.caret = this.end = start + value.length;
    this.inputController.caretPosition(this.caret);
  }
  private calculate(): void {
    try {
      const text = this.expression.trim();
      this.result = compute(text);
      this.records = [text, ...this.records.filter(item => item !== text)].slice(0, 12);
      this.bridge.put('quickHistory', JSON.stringify(this.records));
    } catch (error) {
      this.result = '';
      const code = (error as Error).message;
      this.bridge.notify(code === 'zero' ? this.t('除数不能为零','除數不能為零','Division by zero') :
        code === 'limit' ? this.t('请缩短输入，指数为 ±64 内整数','請縮短輸入，指數為 ±64 內整數','Shorten input or use an integer exponent within ±64') :
        this.t('请检查数字、括号与运算符','請檢查數字、括號與運算符','Check numbers, parentheses and operators'));
    }
  }
  @Builder private quickPanel() {
    Scroll() {
      Column({space: 10}) {
        Text(this.t('精确计算','精確計算','Exact calculation')).fontSize(23).fontWeight(FontWeight.Bold).fontColor(this.foreground())
        Text(this.t('分数和小数可混算。用逗号分隔多项，自动统计。','分數和小數可混算。用逗號分隔多項，自動統計。','Use fractions and decimals. Separate values with commas for statistics.')).fontSize(14).fontColor(this.foreground())
        TextInput({text: this.expression, placeholder: '1/3 + 0.25', controller: this.inputController})
          .maxLength(1024).fontSize(21).height(52).enterKeyType(EnterKeyType.Done)
          .onChange((value: string) => this.changeInput(value)).onSubmit(() => this.calculate())
          .onTextSelectionChange((a: number,b: number) => { this.caret = a; this.end = b; })
        if (this.result) {
          Text(this.result).fontSize(20).fontColor(this.foreground()).copyOption(CopyOptions.LocalDevice)
          Row({space: 10}) {
            if (!this.result.includes('Σ')) {
              Button(this.t('接着算','接著算','Reuse')).onClick(() => this.changeInput('(' + this.result + ')'))
            }
            Button(this.t('分享','分享','Share')).onClick(() => this.bridge.shareCalculation(this.expression + '\n= ' + this.result))
          }
        }
        GridRow({columns: 5, gutter: 6}) {
          ForEach(['7','8','9','÷','⌫','4','5','6','×','(','1','2','3','-',')','0','.',',','+','^','%','AC','='], (key: string) => {
            GridCol({span: key === '=' ? 3 : 1}) {
              Button(key, {type: ButtonType.Normal}).borderRadius(12).height(48).width('100%').fontSize(19)
                .backgroundColor(key === '=' ? '#096B61' : this.dark ? '#34383F' : '#E6ECEF')
                .fontColor(key === '=' ? '#FFFFFF' : this.foreground())
                .onClick(() => {
                  if (key === '=') this.calculate();
                  else if (key === 'AC') this.changeInput('');
                  else this.insertKey(key);
                })
            }
          })
        }
        if (this.recent || this.current) {
          Button(this.t('继续上次工具','繼續上次工具','Resume last tool')).onClick(() => {
            if (this.current) this.quick = false;
            else this.openFile(this.recent);
          })
        }
        if (this.screenWidth < 720) {
          Button(this.t('全部数学工具','全部數學工具','All math tools')).width('100%').backgroundColor('#096B61').onClick(() => { this.quick = false; this.toolsVisible = true; })
        }
        if (this.records.length > 0) {
          Row() {
            Text(this.t('最近计算','最近計算','History')).fontSize(16).fontColor(this.foreground()).layoutWeight(1)
            Button(this.t('清空','清空','Clear')).onClick(() => {
              AlertDialog.show({message: this.t('清除计算历史？','清除計算歷史？','Clear history?'),
                primaryButton: {value:this.t('取消','取消','Cancel'),action:()=>{}},
                secondaryButton: {value:this.t('清除','清除','Clear'),action:()=>{this.records = []; this.bridge.put('quickHistory','[]');}}});
            })
          }
          ForEach(this.records, (item: string) => {
            Text(item).width('100%').fontSize(17).fontColor(this.foreground()).maxLines(2).padding(10)
              .onClick(() => { this.changeInput(item); this.calculate(); })
          })
        }
      }.constraintSize({ maxWidth: 610 }).width('100%').padding(16).alignItems(HorizontalAlign.Start)
    }.height('100%').align(Alignment.Top)
  }
  @Builder private toolsList() {
    Column() {
      TextInput({ text: this.query, placeholder: this.t('搜索数学工具', '搜尋數學工具', 'Search math tools') })
        .onChange(value => this.query = value).margin({ left: 12, right: 12, top: 8, bottom: 8 })
      List() {
        ForEach(this.filtered(), (tool: MathTool) => {
          ListItem() {
            Row() {
              Text(toolLabel(tool, this.language)).fontSize(16).fontColor(this.foreground()).layoutWeight(1)
                .onClick(() => this.openFile(tool.file)).padding({ top: 16, bottom: 16 })
              Button(this.favorites.includes(tool.site) ? '★' : '☆', { type: ButtonType.Normal })
                .width(44).height(44).backgroundColor(Color.Transparent).fontColor(this.foreground())
                .accessibilityText(this.t('收藏', '收藏', 'Favorite')).onClick(() => {
                  this.favorites = this.favorites.includes(tool.site) ? this.favorites.filter(value => value !== tool.site) : this.favorites.concat([tool.site]);
                  this.bridge.put('favorites', this.favorites.join(','));
                })
            }.padding({ left: 16, right: 8 })
          }
        }, (tool: MathTool) => tool.site)
      }.layoutWeight(1).divider({ strokeWidth: 1, color: this.dark ? '#373A40' : '#E3E5E9' })
      Row({ space: 12 }) {
        Select([{ value: '简体中文' }, { value: '繁體中文' }, { value: 'English' }]).selected(this.language === 'en' ? 2 : this.language === 'zh-Hant' ? 1 : 0)
          .onSelect((index: number) => { this.language = ['zh-Hans', 'zh-Hant', 'en'][index]; this.bridge.put('language', this.language); if (this.current) this.openFile(TOOLS.find(tool => tool.site === this.current)?.file || 'index.html'); })
        Toggle({ type: ToggleType.Switch, isOn: this.automatic }).onChange(value => { this.automatic = value; this.bridge.put('automaticUpdates', value.toString()); })
          .accessibilityText(this.t('自动检查更新', '自動檢查更新', 'Automatic update checks'))
      }.padding(12)
    }.height('100%').backgroundColor(this.shellBackground())
  }
  build() {
    Column() {
      Row({ space: 4 }) {
        Button('←', { type: ButtonType.Normal }).width(44).height(44).fontSize(22).backgroundColor(Color.Transparent).fontColor(this.foreground())
          .accessibilityText(this.t('返回', '返回', 'Back')).onClick(() => this.onBackPress())
        Text(this.quick ? 'CYB Math' : this.label()).fontSize(16).fontWeight(FontWeight.Medium).fontColor(this.foreground()).maxLines(1).textOverflow({ overflow: TextOverflow.Ellipsis }).layoutWeight(1)
          .onClick(() => {
            if (this.quick) { this.quick = false; this.toolsVisible = true; return; }
            if (this.screenWidth >= 720 && this.current) {
              this.compactRail = !this.compactRail; this.toolsVisible = false;
              this.bridge.put('compactRail', this.compactRail.toString());
            } else { this.toolsVisible = !this.toolsVisible; }
          })
        if (this.pageReady && this.current && !this.toolsVisible && !this.quick) {
          Button(this.studioActive ? this.t('返回工具','返回工具','Back') : this.current === 'cyb-math' ? this.t('案例库','案例庫','Examples') : this.t('工作台','工作臺','Studio'), { type: ButtonType.Normal })
            .height(44).fontSize(15).backgroundColor(Color.Transparent).fontColor(this.dark ? '#83DCC6' : '#096B61')
            .onClick(() => this.bridge.run('window.CYBStudio.toggle()'))
          if (this.screenWidth >= 720) {
            Button(this.t('保存','儲存','Save')).height(40).backgroundColor('#096B61').onClick(() => this.bridge.run('window.CYBHarmony.saveProject()'))
          }
        }
        Button('⋮', { type: ButtonType.Normal }).width(44).height(44).fontSize(24).backgroundColor(Color.Transparent).fontColor(this.foreground())
          .accessibilityText(this.t('菜单', '選單', 'Menu')).bindMenu([
            { value: this.t('精确计算','精確計算','Exact calculation'), action: () => this.showQuick() },
            { value: this.t('数学工具', '數學工具', 'Math tools'), action: () => { this.quick = false; this.toolsVisible = true; } },
            { value: this.t('保存学习项目', '儲存學習專案', 'Save project'), enabled: this.pageReady && this.current.length > 0, action: () => this.bridge.run('window.CYBHarmony.saveProject()') },
            { value: this.t('打开学习项目', '開啟學習專案', 'Open project'), enabled: this.pageReady && this.current.length > 0, action: () => this.openProject() },
            { value: this.t('分享', '分享', 'Share'), enabled: this.pageReady && this.current.length > 0, action: () => this.bridge.run('window.CYBHarmony.share()') },
            { value: this.t('切换主题', '切換主題', 'Switch theme'), enabled: this.pageReady && this.current.length > 0, action: () => this.bridge.run("window.CYBToolAction('theme')") },
            { value: this.t('帮助', '說明', 'Help'), enabled: this.pageReady && this.current.length > 0, action: () => this.bridge.run("window.CYBToolAction('help')") },
            { value: this.t('检查更新', '檢查更新', 'Check for updates'), action: () => this.bridge.checkUpdates(true) }
          ])
      }.height(48).padding({ left: 4, right: 4 }).backgroundColor(this.shellBackground())
      Row() {
        if (this.quick ? this.screenWidth >= 720 : (this.toolsVisible || !this.current || (this.screenWidth >= 720 && !this.compactRail))) { Column() { this.toolsList(); }.width(this.screenWidth >= 720 && (this.current || this.quick) ? (this.screenWidth >= 1100 ? 280 : 224) : '100%').height('100%'); }
        if (this.quick) { Column() { this.quickPanel(); }.layoutWeight(1).height('100%') }
        if (this.current) {
          Web({ src: $rawfile('pages/index.html'), controller: this.controller })
            .javaScriptAccess(true).domStorageAccess(true).fileAccess(true).mixedMode(MixedMode.None)
            .javaScriptProxy({ object: this.bridge, name: 'CYBNative', methodList: ['editorState', 'pageState', 'persist', 'handoff', 'save', 'open', 'share'], controller: this.controller })
            .onPageEnd(() => { if (this.pendingFile) { const file = this.pendingFile; this.pendingFile = ''; this.bridge.run('window.CYBHarmony.navigate(' + JSON.stringify(file) + ',' + JSON.stringify(this.language) + ')'); } })
            .visibility(this.quick || this.toolsVisible && this.screenWidth < 720 ? Visibility.None : Visibility.Visible).layoutWeight(1).height('100%')
            .onUrlLoadIntercept((event) => { if (!event) return false; const url: string = typeof event.data === 'string' ? event.data : event.data.getRequestUrl(); if (/^https?:/.test(url)) { (getContext(this) as common.UIAbilityContext).startAbility({ action: 'ohos.want.action.viewData', uri: url }); return true; } return false; })
        }
      }.layoutWeight(1).width('100%')
      if (this.keys.length > 0 && !this.toolsVisible && !this.quick) {
        Scroll() {
          Row() {
            ForEach(this.keys, (key: MathKey) => {
              Button(key.label, { type: ButtonType.Normal }).width(48).height(48).fontSize(17).backgroundColor(Color.Transparent).fontColor(this.foreground()).focusable(false)
                .onClick(() => this.bridge.run('window.CYBHarmony.insert(' + JSON.stringify(key.value) + ')'))
            }, (key: MathKey) => key.value)
            Button('⌄', { type: ButtonType.Normal }).width(48).height(48).backgroundColor(Color.Transparent).fontColor(this.foreground())
              .accessibilityText(this.t('收起', '收起', 'Hide')).onClick(() => { this.keys = []; this.bridge.run('window.CYBEditor.blur()'); })
          }
        }.scrollable(ScrollDirection.Horizontal).scrollBar(BarState.Off).height(48).width('100%').backgroundColor(this.shellBackground())
      }
    }.height('100%').width('100%').backgroundColor(this.shellBackground()).onAreaChange((_oldArea: Area, area: Area) => { this.screenWidth = Number(area.width); })
  }
}
