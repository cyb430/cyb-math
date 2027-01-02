type Release = {
  id: string;
  fileName: string;
  title: string;
  version: string;
  platform: string;
  description: string;
  size: string;
  bytes: number;
  sha256: string;
  contentType: string;
  tone: 'blue' | 'green' | 'amber';
  badge?: string;
};

type Locale = 'zh-Hans' | 'zh-Hant' | 'en';

const UI = Object.freeze({
  'zh-Hans': {
    htmlLang: 'zh-CN', meta: '下载 CYB Math Windows、Android 离线版与当前项目源码。', title: '下载中心｜CYB Math',
    back: '返回工具总览 →', kicker: '下载中心', heading: '把完整数学工具箱\n带到你的设备上',
    lead: '2.0 打开即用原生计算器，支持分数、小数、统计和历史续算。12 个专业工具共用离线网页引擎，提供 71 个工作台模式和 136 个案例。',
    proofs: ['本地计算', '无需登录', '公开 SHA-256', 'Cloudflare 分发'], downloadsLabel: '下载项目',
    version: '版本', download: '下载', fileInfo: '文件信息与 SHA-256', copyHash: '复制校验值', copied: '已复制', manualCopy: '请手动复制',
    mirrorKicker: '旧版备用下载', mirrorTitle: '百度网盘下载', mirrorText: '此备用链接记录的是较旧快照：Windows 1.0.5、Android 1.0.4 和 2026-09-24 源码包。当前版本请使用上方下载按钮。',
    harmonyKicker: '开发进度', harmonyTitle: '鸿蒙版 · 工程预览', harmonyStatus: '尚未开放安装',
    harmonyLead: '鸿蒙 2.0 使用 ArkUI 原生计算首页和历史记录，专业工具运行在 ArkWeb 中。工程包已编译，待签名和真机验证后开放安装。',
    harmonySteps: [
      ['已完成', '原生应用界面', '工具导航、收藏、平板布局、数学符号按键及系统文件与分享入口。'],
      ['已完成', '离线数学工具与工程构建', '主站和 12 个数学工具已集成，已生成 2.0 未签名 HAP。'],
      ['待完成', '签名与设备验收', '配置开发者签名，在鸿蒙真机上验证安装、性能和完整功能。'],
      ['待完成', '正式发布', '完成发布签名、最终验收后提供安装包。'],
    ],
    harmonySource: '查看鸿蒙源码', harmonyWeb: '使用网页版',
    latestSource: '查看 GitHub 最新源码', openBaidu: '打开百度网盘', extractCode: '提取码', noticeLabel: '安装提示：',
    notice: 'Windows 发行包目前没有商业代码签名证书，SmartScreen 可能显示“未知发布者”；Android 首次安装需要允许安装未知应用。请只使用本页或公开的百度网盘备用链接，并核对 SHA-256。数学结果仅供学习辅助，关键结果请自行复核。',
    released: '发布于', footer: '© CYB Math · 免费数学工具集', language: '语言', recommended: '推荐',
  },
  'zh-Hant': {
    htmlLang: 'zh-Hant', meta: '下載 CYB Math Windows、Android 離線版與目前的專案原始碼。', title: '下載中心｜CYB Math',
    back: '返回工具總覽 →', kicker: '下載中心', heading: '把完整的數學工具箱\n帶到你的裝置上',
    lead: '2.0 開啟即用原生計算機，支援分數、小數、統計和歷史續算。12 個專業工具共用離線網頁引擎，提供 71 個工作臺模式和 136 個案例。',
    proofs: ['本機運算', '無須登入', '公開 SHA-256', 'Cloudflare 分發'], downloadsLabel: '下載項目',
    version: '版本', download: '下載', fileInfo: '檔案資訊與 SHA-256', copyHash: '複製校驗值', copied: '已複製', manualCopy: '請手動複製',
    mirrorKicker: '舊版備用下載', mirrorTitle: '百度網盤下載', mirrorText: '此備用連結記錄的是較舊快照：Windows 1.0.5、Android 1.0.4 與 2026-09-24 原始碼壓縮檔。目前版本請使用上方下載按鈕。',
    harmonyKicker: '開發進度', harmonyTitle: '鴻蒙版 · 工程預覽', harmonyStatus: '尚未開放安裝',
    harmonyLead: '鴻蒙 2.0 採用 ArkUI 原生計算首頁與歷史紀錄，專業工具在 ArkWeb 中執行。工程套件已編譯，待簽章與實機驗證後開放安裝。',
    harmonySteps: [
      ['已完成', '原生應用程式介面', '工具導覽、收藏、平板配置、數學符號按鍵及系統檔案與分享入口。'],
      ['已完成', '離線數學工具與專案建置', '主站和 12 個數學工具已整合，已產生 2.0 未簽章 HAP。'],
      ['待完成', '簽章與裝置驗收', '設定開發者簽章，在鴻蒙實機上驗證安裝、效能與完整功能。'],
      ['待完成', '正式發佈', '完成發佈簽章及最終驗收後提供安裝套件。'],
    ],
    harmonySource: '查看鴻蒙原始碼', harmonyWeb: '使用網頁版',
    latestSource: '查看 GitHub 最新原始碼', openBaidu: '開啟百度網盤', extractCode: '提取碼', noticeLabel: '安裝提示：',
    notice: 'Windows 發行檔目前未使用商業程式碼簽章憑證，SmartScreen 可能顯示「未知的發行者」；Android 首次安裝時需允許安裝未知的應用程式。請只使用本頁或公開的百度網盤備用連結，並核對 SHA-256。數學結果僅供學習輔助，重要結果請自行驗證。',
    released: '發佈於', footer: '© CYB Math · 免費數學工具集', language: '語言', recommended: '推薦',
  },
  en: {
    htmlLang: 'en', meta: 'Download CYB Math for Windows and Android, or get the current project source.', title: 'Downloads | CYB Math',
    back: 'Back to all tools →', kicker: 'Download center', heading: 'Take the complete math toolkit\nwith you',
    lead: 'Start with a native calculator for exact fractions, decimals, statistics and reusable history. The 12 specialist tools share an offline web engine with 71 Studio modes and 136 examples.',
    proofs: ['Runs locally', 'No sign-in', 'Published SHA-256', 'Cloudflare delivery'], downloadsLabel: 'Downloads',
    version: 'Version', download: 'Download', fileInfo: 'File details and SHA-256', copyHash: 'Copy checksum', copied: 'Copied', manualCopy: 'Copy manually',
    mirrorKicker: 'Older backup', mirrorTitle: 'Baidu Netdisk download', mirrorText: 'This backup lists an older snapshot: Windows 1.0.5, Android 1.0.4, and the 2026-09-24 source archive. Use the buttons above for the current release.',
    harmonyKicker: 'Development progress', harmonyTitle: 'HarmonyOS NEXT · Engineering preview', harmonyStatus: 'Not yet installable',
    harmonyLead: 'The 2.0 build includes a native ArkUI calculator and history. Specialist tools use ArkWeb. Signing and physical device tests are pending.',
    harmonySteps: [
      ['Complete', 'Native app interface', 'Tool navigation, favorites, tablet layout, math-symbol keys, and system file and share entry points.'],
      ['Complete', 'Offline math tools and build', 'The home page and 12 tools are included in an unsigned 2.0 HAP.'],
      ['Pending', 'Signing and device validation', 'Configure developer signing and verify installation, performance, and features on a HarmonyOS device.'],
      ['Pending', 'Public release', 'Provide an installable package after release signing and final validation.'],
    ],
    harmonySource: 'View HarmonyOS source', harmonyWeb: 'Use the web version',
    latestSource: 'View latest source on GitHub', openBaidu: 'Open Baidu Netdisk', extractCode: 'Code', noticeLabel: 'Before you install: ',
    notice: 'The Windows builds are not signed with a commercial code-signing certificate, so SmartScreen may show “Unknown publisher.” Android may ask you to allow installation from this source the first time. Download only from this page or the published Baidu mirror, and verify the SHA-256 checksum. The math results are learning aids; verify important results independently.',
    released: 'Released', footer: '© CYB Math · Free math toolkit', language: 'Language', recommended: 'Recommended',
  },
});

const RELEASE_COPY = Object.freeze({
  'zh-Hans': {
    'windows-setup': ['Windows 安装版', 'Windows 10 / 11 · x64', '可选择安装目录，并创建桌面与开始菜单快捷方式。'],
    'windows-portable': ['Windows 便携版', 'Windows 10 / 11 · x64', '无需安装，下载后直接运行，适合 U 盘或临时使用。'],
    android: ['Android 版', 'Android 7.0 及以上', '数学计算离线可用；仅升级检查使用网络。首次安装需允许安装未知应用。'],
    source: ['项目源码 · 2.0', '网页 + Windows + Android + 鸿蒙工程', '包含 2.0 构建脚本、数学测试和鸿蒙工程。签名材料不随源码分发。'],
  },
  'zh-Hant': {
    'windows-setup': ['Windows 安裝版', 'Windows 10 / 11 · x64', '可選擇安裝位置，並建立桌面與開始功能表捷徑。'],
    'windows-portable': ['Windows 免安裝版', 'Windows 10 / 11 · x64', '下載後即可直接執行，適合隨身碟或臨時使用。'],
    android: ['Android 版', 'Android 7.0 以上', '數學計算可離線使用；僅檢查更新時使用網路。首次安裝需允許未知來源。'],
    source: ['專案原始碼 · 2.0', '網頁 + Windows + Android + 鴻蒙專案', '包含 2.0 建置指令碼、數學測試和鴻蒙專案。簽章資料不隨原始碼散發。'],
  },
  en: {
    'windows-setup': ['Windows installer', 'Windows 10 / 11 · x64', 'Choose an installation folder and add Desktop and Start menu shortcuts.'],
    'windows-portable': ['Windows portable', 'Windows 10 / 11 · x64', 'No installation required. Run it directly from a folder or USB drive.'],
    android: ['Android app', 'Android 7.0 or later', 'Math tools work offline; only update checks use the network. Android may ask for install permission.'],
    source: ['Project source · 2.0', 'Web + Windows + Android + HarmonyOS', 'Includes build scripts, math tests and the HarmonyOS project. Signing credentials are excluded.'],
  },
});

const RELEASE_DATE = '2027-01-02';
const CHUNK_BYTES = 16 * 1024 * 1024;

const RELEASES: readonly Release[] = Object.freeze([
  {
    id: 'windows-setup',
    fileName: 'CYB-Math-2.0.0-x64-Setup.exe',
    title: 'Windows 安装版',
    version: '2.0.0',
    platform: 'Windows 10 / 11 · x64',
    description: '可选择安装目录，并创建桌面与开始菜单快捷方式。',
    size: '118.3 MiB',
    bytes: 124043505,
    sha256: 'CA2CDA71C898C4203955C79171DD1C5E664D19B6DF18C1BABBDAC10AAB47CE95',
    contentType: 'application/vnd.microsoft.portable-executable',
    tone: 'blue',
    badge: '推荐',
  },
  {
    id: 'windows-portable',
    fileName: 'CYB-Math-2.0.0-x64-Portable.exe',
    title: 'Windows 便携版',
    version: '2.0.0',
    platform: 'Windows 10 / 11 · x64',
    description: '无需安装，下载后直接运行，适合 U 盘或临时使用。',
    size: '118.1 MiB',
    bytes: 123832975,
    sha256: '96AEAF19DCF2B4BE4AD94F2063B5D207F06104C8CBAF54380EB57B5B17F2A66C',
    contentType: 'application/vnd.microsoft.portable-executable',
    tone: 'blue',
  },
  {
    id: 'android',
    fileName: 'CYB-Math-Android-2.0.0.apk',
    title: 'Android 版',
    version: '2.0.0',
    platform: 'Android 7.0 及以上',
    description: '数学计算离线可用；仅升级检查使用网络。首次安装需允许安装未知应用。',
    size: '17.5 MiB',
    bytes: 18360031,
    sha256: 'CCA226CBB1849F477DD3E6835D2FD24061E6C244109C433B4252527907430356',
    contentType: 'application/vnd.android.package-archive',
    tone: 'green',
  },
  {
    id: 'source',
    fileName: 'CYB-Math-Source-2027-01-02.zip',
    title: '项目源码',
    version: '2027-01-02',
    platform: '网页 + Windows + Android + 鸿蒙工程',
    description: '包含主站、12 个工具站、个人主页和三端应用源码。鸿蒙签名包尚未提供。',
    size: '105.4 MiB',
    bytes: 110499804,
    sha256: 'CB62BB964A5FE2206C8D352CC130FAF7302D5D73F27887ED0EAD8587BA89E390',
    contentType: 'application/zip',
    tone: 'amber',
  },
]);

const BY_FILE = new Map(RELEASES.map((release) => [release.fileName, release]));

const SECURITY_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
});

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

function releaseCard(release: Release, locale: Locale): string {
  const text = UI[locale];
  const copy = RELEASE_COPY[locale][release.id as keyof typeof RELEASE_COPY[typeof locale]];
  const badge = release.badge ? `<span class="badge">${escapeHtml(text.recommended)}</span>` : '';
  return `
    <article class="release-card ${release.tone}">
      <div class="card-top">
        <div>
          <div class="platform">${escapeHtml(copy[1])}</div>
          <h2>${escapeHtml(copy[0])}</h2>
        </div>
        ${badge}
      </div>
      <p>${escapeHtml(copy[2])}</p>
      <div class="meta"><span>${escapeHtml(text.version)} ${escapeHtml(release.version)}</span><span>${escapeHtml(release.size)}</span></div>
      <a class="download-button" href="/files/${encodeURIComponent(release.fileName)}" aria-label="${escapeHtml(text.download + ' · ' + copy[0])}">${escapeHtml(text.download)} ↓</a>
      ${release.id === 'source' ? `<a class="latest-source" href="https://github.com/cyb430/cyb-math" target="_blank" rel="noopener noreferrer">${escapeHtml(text.latestSource)}</a>` : ''}
      <details>
        <summary>${escapeHtml(text.fileInfo)}</summary>
        <div class="file-name">${escapeHtml(release.fileName)}</div>
        <code tabindex="0" aria-label="SHA-256">${release.sha256}</code>
        <button class="copy" type="button" data-copy="${release.sha256}">${escapeHtml(text.copyHash)}</button>
      </details>
    </article>`;
}

function renderPage(env: Env, locale: Locale): string {
  const text = UI[locale];
  const hasBaiduMirror = /^https:\/\//i.test(env.BAIDU_SHARE_URL);
  const baiduMirror = hasBaiduMirror ? `
    <section class="mirror" aria-labelledby="mirror-title">
      <div>
        <div class="kicker">${escapeHtml(text.mirrorKicker)}</div>
        <h2 id="mirror-title">${escapeHtml(text.mirrorTitle)}</h2>
        <p>${escapeHtml(text.mirrorText)}</p>
      </div>
      <a class="secondary-button" href="${escapeHtml(env.BAIDU_SHARE_URL)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text.openBaidu)}${env.BAIDU_EXTRACT_CODE ? ` · ${escapeHtml(text.extractCode)} ${escapeHtml(env.BAIDU_EXTRACT_CODE)}` : ''}</a>
    </section>` : '';

  return `<!doctype html>
<html lang="${text.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="${escapeHtml(text.meta)}">
  <title>${escapeHtml(text.title)}</title>
  <style>
    :root { color-scheme: light; --ink:#17243a; --muted:#60708a; --line:#dce4ef; --paper:#fff; --wash:#f5f8fc; --blue:#356fca; --green:#218568; --amber:#a96818; }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { margin:0; color:var(--ink); background:var(--wash); font:15px/1.65 "Microsoft YaHei UI","Microsoft YaHei",system-ui,sans-serif; }
    a { color:inherit; }
    .shell { width:min(1080px,calc(100% - 32px)); margin:0 auto; }
    header { display:flex; align-items:center; justify-content:space-between; gap:18px; padding:25px 0; }
    .head-actions { display:flex; align-items:center; gap:12px; }
    .language { min-height:36px; padding:0 8px; border:1px solid var(--line); border-radius:9px; color:#40516d; background:#fff; font:600 12px/1 system-ui,sans-serif; cursor:pointer; }
    .brand { display:flex; align-items:center; gap:11px; text-decoration:none; font-weight:720; letter-spacing:.02em; }
    .mark { display:grid; place-items:center; width:34px; height:34px; border-radius:11px; color:white; background:#356fca; box-shadow:0 7px 18px rgba(53,111,202,.23); font:700 17px/1 Georgia,serif; }
    .back { color:#4e607b; text-decoration:none; font-size:14px; }
    .back:hover { color:#234b87; }
    .hero { padding:18px 0 24px; }
    .kicker { color:#356fca; font-size:12px; font-weight:750; letter-spacing:.12em; text-transform:uppercase; }
    h1 { max-width:800px; margin:10px 0 16px; font-size:32px; line-height:1.2; letter-spacing:0; }
    .lead { max-width:710px; margin:0; color:#50617d; font-size:17px; }
    .proof { display:flex; flex-wrap:wrap; gap:10px; margin-top:24px; }
    .proof span { padding:7px 11px; border:1px solid rgba(73,103,148,.15); border-radius:999px; color:#435773; background:rgba(255,255,255,.7); font-size:13px; }
    .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; padding:8px 0 34px; }
    .release-card { position:relative; overflow:hidden; padding:24px; border:1px solid var(--line); border-radius:8px; background:var(--paper); }
    .release-card::before { content:""; position:absolute; inset:0 auto 0 0; width:4px; background:var(--blue); }
    .release-card.green::before { background:var(--green); }
    .release-card.amber::before { background:var(--amber); }
    .card-top { display:flex; justify-content:space-between; align-items:flex-start; gap:14px; }
    .platform { color:var(--muted); font-size:12px; }
    h2 { margin:4px 0 0; font-size:21px; line-height:1.3; }
    .badge { padding:4px 8px; border-radius:999px; color:#245aa8; background:#e7f0ff; font-size:12px; font-weight:700; }
    .release-card p { min-height:50px; margin:14px 0; color:#5d6d85; }
    .meta { display:flex; gap:8px 16px; flex-wrap:wrap; color:#6a7890; font-size:13px; }
    .download-button,.secondary-button { display:inline-flex; align-items:center; justify-content:center; min-height:42px; margin-top:19px; padding:0 18px; border-radius:11px; color:white; background:#2f68bd; text-decoration:none; font-weight:680; }
    .green .download-button { background:#21775f; }
    .amber .download-button { background:#9a621c; }
    .download-button:hover,.secondary-button:hover { filter:brightness(.95); transform:translateY(-1px); }
    .latest-source { display:inline-block; margin:12px 0 0 14px; color:#285ca8; font-size:13px; font-weight:650; text-underline-offset:3px; }
    details { margin-top:16px; padding-top:14px; border-top:1px solid #e7ecf3; color:#64738a; font-size:12px; }
    summary { cursor:pointer; }
    .file-name { margin-top:10px; overflow-wrap:anywhere; color:#394b68; }
    code { display:block; margin-top:7px; padding:9px 10px; overflow-wrap:anywhere; border-radius:9px; color:#40516d; background:#f2f5f9; font:11px/1.55 Consolas,monospace; }
    .copy { margin-top:8px; padding:5px 9px; border:1px solid #cfdae8; border-radius:8px; color:#4e607a; background:#fff; cursor:pointer; }
    .mirror { display:flex; align-items:center; justify-content:space-between; gap:24px; margin:6px 0 34px; padding:22px 0; border-block:1px solid #d9e3f0; }
    .harmony-progress { margin:0 0 34px; padding:26px 0 30px; border-block:1px solid #d9e3f0; }
    .harmony-head { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .harmony-head h2 { margin:3px 0 0; }
    .harmony-status { color:#8b5316; font-size:13px; font-weight:700; }
    .harmony-lead { max-width:780px; margin:10px 0 18px; color:#50617d; }
    .harmony-steps { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 28px; margin:0; padding:0; list-style:none; }
    .harmony-steps li { min-width:0; padding:13px 0; border-top:1px solid #e2e9f2; }
    .harmony-step-state { display:block; color:#24755e; font-size:12px; font-weight:750; }
    .harmony-steps li.pending .harmony-step-state { color:#956018; }
    .harmony-step-title { display:block; margin-top:2px; font-weight:700; }
    .harmony-step-copy { display:block; margin-top:3px; color:#5d6d85; font-size:13px; }
    .harmony-actions { display:flex; flex-wrap:wrap; gap:18px; margin-top:15px; }
    .harmony-actions a { color:#285ca8; font-weight:650; text-decoration-thickness:1px; text-underline-offset:3px; }
    .mirror p { margin:7px 0 0; color:#5d6d85; }
    .mirror .secondary-button { flex:0 0 auto; margin:0; background:#3f6daa; }
    .notice { margin:0 0 34px; padding:20px 0; color:#56667e; }
    button, a, select { letter-spacing:0; }
    :where(button,a,select,summary,code):focus-visible { outline:2px solid var(--green); outline-offset:3px; }
    code { user-select:all; }
    .copy { min-height:36px; }
    .notice strong { color:#283b59; }
    footer { display:flex; justify-content:space-between; gap:18px; padding:25px 0 36px; border-top:1px solid #dde5ef; color:#718098; font-size:13px; }
    @media (max-width:720px) { .grid,.harmony-steps{grid-template-columns:1fr}.hero{padding-top:34px}.release-card p{min-height:0}.latest-source{display:block;margin:11px 0 0}.mirror,footer{align-items:flex-start;flex-direction:column}.mirror .secondary-button{width:100%}.head-actions{gap:7px}.back{font-size:0}.back::after{content:'⌂';font-size:18px} }
    @media (prefers-reduced-motion:reduce) { html{scroll-behavior:auto}.download-button,.secondary-button{transition:none} }
  </style>
</head>
<body>
  <div class="shell">
    <header>
      <a class="brand" href="https://cyb-math.cn/"><span class="mark">∑</span><span>CYB Math</span></a>
      <div class="head-actions"><label><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">${escapeHtml(text.language)}</span><select class="language" id="language" aria-label="${escapeHtml(text.language)}"><option value="zh-Hans"${locale === 'zh-Hans' ? ' selected' : ''}>简体</option><option value="zh-Hant"${locale === 'zh-Hant' ? ' selected' : ''}>繁體</option><option value="en"${locale === 'en' ? ' selected' : ''}>EN</option></select></label><a class="back" href="https://cyb-math.cn/">${escapeHtml(text.back)}</a></div>
    </header>
    <main>
      <section class="hero">
        <div class="kicker">${escapeHtml(text.kicker)}</div>
        <h1>CYB Math · ${escapeHtml(text.kicker)}</h1>
        <p class="lead">${escapeHtml(text.lead)}</p>
        <div class="proof">${text.proofs.map((proof) => `<span>${escapeHtml(proof)}</span>`).join('')}</div>
      </section>
      <section class="grid" aria-label="${escapeHtml(text.downloadsLabel)}">
        ${RELEASES.map((release) => releaseCard(release, locale)).join('')}
      </section>
      <section class="harmony-progress" data-cyb-harmony-progress aria-labelledby="harmony-title">
        <div class="kicker">${escapeHtml(text.harmonyKicker)}</div>
        <div class="harmony-head"><h2 id="harmony-title">${escapeHtml(text.harmonyTitle)}</h2><span class="harmony-status">${escapeHtml(text.harmonyStatus)}</span></div>
        <p class="harmony-lead">${escapeHtml(text.harmonyLead)}</p>
        <ol class="harmony-steps">${text.harmonySteps.map((step, index) => `<li class="${index < 2 ? 'complete' : 'pending'}"><span class="harmony-step-state">${escapeHtml(step[0])}</span><strong class="harmony-step-title">${escapeHtml(step[1])}</strong><span class="harmony-step-copy">${escapeHtml(step[2])}</span></li>`).join('')}</ol>
        <div class="harmony-actions"><a href="https://github.com/cyb430/cyb-math/tree/main/work/cyb-math-harmony" target="_blank" rel="noopener noreferrer">${escapeHtml(text.harmonySource)}</a><a href="https://cyb-math.cn/">${escapeHtml(text.harmonyWeb)}</a></div>
      </section>
      ${baiduMirror}
      <section class="notice">
        <strong>${escapeHtml(text.noticeLabel)}</strong>${escapeHtml(text.notice)}
      </section>
    </main>
    <footer><span>${escapeHtml(text.released)} ${RELEASE_DATE}</span><span>${escapeHtml(text.footer)}</span></footer>
  </div>
  <script>
    const language = document.getElementById('language');
    language.addEventListener('change', () => {
      try { localStorage.setItem('cyb-language', language.value); } catch {}
      document.cookie = 'cyb-language=' + encodeURIComponent(language.value) + '; Domain=.cyb-math.cn; Path=/; Max-Age=31536000; SameSite=Lax';
      const next = new URL(location.href); next.searchParams.set('lang', language.value); location.href = next;
    });
    document.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-copy]');
      if (!button) return;
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = ${JSON.stringify(text.copied)};
        setTimeout(() => { button.textContent = ${JSON.stringify(text.copyHash)}; }, 1200);
      } catch {
        button.textContent = ${JSON.stringify(text.manualCopy)};
        const code = button.parentElement.querySelector('code');
        const range = document.createRange(); range.selectNodeContents(code);
        const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
        code.focus();
      }
    });
  </script>
</body>
</html>`;
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function resolveLocale(request: Request): Locale {
  const url = new URL(request.url);
  const query = url.searchParams.get('lang');
  if (query === 'zh-Hans' || query === 'zh-Hant' || query === 'en') return query;
  const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)cyb-language=([^;]+)/)?.[1];
  if (cookie) {
    try {
      const value = decodeURIComponent(cookie);
      if (value === 'zh-Hans' || value === 'zh-Hant' || value === 'en') return value;
    } catch {}
  }
  const accepted = request.headers.get('Accept-Language') || '';
  if (/^zh-(TW|HK|MO|Hant)/i.test(accepted)) return 'zh-Hant';
  if (/^en/i.test(accepted)) return 'en';
  return 'zh-Hans';
}

function pageResponse(request: Request, env: Env): Response {
  const locale = resolveLocale(request);
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; img-src data:; font-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  });
  headers.set('Content-Language', UI[locale].htmlLang);
  headers.set('Vary', 'Cookie, Accept-Language');
  return withSecurityHeaders(new Response(renderPage(env, locale), { headers }));
}

type ByteRange = { start: number; end: number };

function parseByteRange(value: string | null, total: number): ByteRange | 'invalid' | null {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
  if (!match || (!match[1] && !match[2])) return 'invalid';

  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return 'invalid';
    return { start: Math.max(0, total - suffix), end: total - 1 };
  }

  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : total - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start >= total || requestedEnd < start) return 'invalid';
  return { start, end: Math.min(requestedEnd, total - 1) };
}

function chunkPath(release: Release, part: number): string {
  return `/__chunks/${release.id}/${String(part).padStart(3, '0')}.part`;
}

function compositeStream(request: Request, env: Env, release: Release, range: ByteRange): ReadableStream<Uint8Array> {
  // Native piping avoids running JavaScript for each network buffer. Fixed length
  // also makes truncated transfers fail instead of appearing to be complete files.
  const { readable, writable } = new FixedLengthStream(range.end - range.start + 1);
  const pipeline = (async () => {
    const first = Math.floor(range.start / CHUNK_BYTES);
    const last = Math.floor(range.end / CHUNK_BYTES);
    for (let part = first; part <= last; part += 1) {
      const length = Math.min(CHUNK_BYTES, release.bytes - part * CHUNK_BYTES);
      const start = Math.max(0, range.start - part * CHUNK_BYTES);
      const end = Math.min(length - 1, range.end - part * CHUNK_BYTES);
      const partial = start !== 0 || end !== length - 1;
      const asset = await env.ASSETS.fetch(new Request(new URL(chunkPath(release, part), request.url)));
      if (asset.status !== 200 || !asset.body) throw new Error('Release chunk unavailable');
      if (partial) {
        // Asset bindings do not consistently honor Range. A boundary chunk is
        // bounded to 16 MiB; only full chunks use the zero-copy native pipeline.
        const buffer = await asset.arrayBuffer();
        if (buffer.byteLength !== length) throw new Error('Release chunk size mismatch');
        const writer = writable.getWriter();
        try { await writer.write(new Uint8Array(buffer, start, end - start + 1)); }
        finally { writer.releaseLock(); }
      } else {
        await asset.body.pipeTo(writable, { preventClose: true });
      }
    }
    await writable.close();
  })();
  void pipeline.catch(async (error: unknown) => {
    console.error('Release stream failed', error instanceof Error ? error.message : 'unknown error');
    try { await writable.abort(error); } catch {}
  });
  return readable;
}

function fileResponse(request: Request, env: Env, release: Release): Response {
  const etag = `"sha256-${release.sha256}"`;
  const validators = request.headers.get('If-None-Match')?.split(',').map(value => value.trim().replace(/^W\//, '')) || [];
  if (validators.includes(etag) || validators.includes('*')) return withSecurityHeaders(new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'public, max-age=86400, immutable' } }));
  const ifRange = request.headers.get('If-Range');
  const parsedRange = parseByteRange(ifRange && ifRange !== etag ? null : request.headers.get('Range'), release.bytes);
  if (parsedRange === 'invalid') {
    return withSecurityHeaders(new Response('Requested Range Not Satisfiable', {
      status: 416,
      headers: { 'Content-Range': `bytes */${release.bytes}` },
    }));
  }

  const range = parsedRange ?? { start: 0, end: release.bytes - 1 };
  const partial = parsedRange !== null;
  const headers = new Headers();
  headers.set('Content-Type', release.contentType);
  headers.set('ETag', etag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Disposition', `attachment; filename="${release.fileName}"`);
  headers.set('Cache-Control', 'public, max-age=86400, immutable');
  headers.set('Content-Length', String(range.end - range.start + 1));
  if (partial) headers.set('Content-Range', `bytes ${range.start}-${range.end}/${release.bytes}`);
  if (request.method === 'HEAD') return withSecurityHeaders(new Response(null, { status: partial ? 206 : 200, headers }));
  return withSecurityHeaders(new Response(compositeStream(request, env, release, range), { status: partial ? 206 : 200, headers }));
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return withSecurityHeaders(new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } }));
    }

    if (url.pathname === '/' || url.pathname === '/index.html') return request.method === 'HEAD'
      ? withSecurityHeaders(new Response(null, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
      : pageResponse(request, env);

    if (url.pathname === '/health') {
      return withSecurityHeaders(Response.json({ ok: true, releaseDate: RELEASE_DATE, files: RELEASES.length }));
    }

    if (url.pathname.startsWith('/files/')) {
      let fileName: string;
      try {
        fileName = decodeURIComponent(url.pathname.slice('/files/'.length));
      } catch {
        return withSecurityHeaders(new Response('Bad Request', { status: 400 }));
      }
      const release = BY_FILE.get(fileName);
      if (!release && ['CYB-Math-1.0.6-x64-Setup.exe','CYB-Math-1.0.6-x64-Portable.exe','CYB-Math-Android-1.0.5.apk','CYB-Math-Source-2026-09-28.zip'].includes(fileName)) {
        return Response.redirect('https://github.com/cyb430/cyb-math/releases/download/v2026.09.28/' + fileName, 302);
      }
      if (!release) return withSecurityHeaders(new Response('Not Found', { status: 404 }));
      return fileResponse(request, env, release);
    }

    return withSecurityHeaders(new Response('Not Found', { status: 404 }));
  },
} satisfies ExportedHandler<Env>;
