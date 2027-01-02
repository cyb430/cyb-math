import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../ux/serve.mjs';
import { SITES } from '../../work/cyb-math-apk-offline/scripts/site-map.mjs';

const server = await startServer(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const platform of ['android', 'harmony']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 760 } });
    await context.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    await context.addInitScript(platform => {
      window.events = [];
      const collect = type => async data => { window.events.push({type, data}); return {}; };
      if (platform === 'android') {
        window.Capacitor = { isNativePlatform: () => true, Plugins: {
          AppHost: { pageState: collect('page'), editorState: collect('edit'), share: collect('share') },
          FileSaver: { save: collect('save') }
        }};
      } else {
        const send = type => raw => {
          const data = JSON.parse(raw);
          collect(type)(data.payload || data);
          if (data.id) window.CYBHarmony.result(data.id, {saved:true});
        };
        window.CYBNative = { pageState: send('page'), editorState: send('edit'),
          share: send('share'), save: send('save'), persist: send('persist') };
      }
    }, platform);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const site of SITES) {
      await page.goto(origin + '/' + platform + '/' + site.file, {timeout:45000});
      await page.waitForFunction(() => window.CYBStudio && (window.CYBApp || window.CYBHarmony));
      await page.evaluate(() => window.CYBStudio.toggle());
      await page.waitForFunction(() => window.CYBStudio.active());
      if (site.file !== 'index.html') {
        const input = page.locator('#v-studio #input');
        await input.waitFor({state:'visible'});
        const raw = await page.evaluate(() => window.CYBSession.snapshot());
        const data = JSON.parse(raw);
        assert.equal(data.version, 2);
        assert.equal(data.site, site.source);
        const link = new URL(await page.evaluate(() => window.CYBStudio.link()));
        assert.equal(link.origin, 'https://' + site.host);
        assert.ok(link.hash.startsWith('#studio='));
        await input.focus();
        await page.waitForFunction(() => window.events.some(x => x.type === 'edit' && x.data.active));
        await page.evaluate(() => window.CYBEditor.insert('7'));
        assert.notEqual(await input.inputValue(), data.pages[data.active].t);
        data.pages[data.active].note = 'π · ' + site.source;
        await page.evaluate(project => window.CYBSession.stage(JSON.stringify(project)), data);
        assert.equal(await input.inputValue(), data.pages[data.active].t);
        await page.evaluate(() => (window.CYBApp || window.CYBHarmony).saveProject());
        await page.waitForFunction(() => window.events.some(x => x.type === 'save'));
        const encoded = await page.evaluate(() => window.events.find(x => x.type === 'save').data.base64);
        const file = JSON.parse(Buffer.from(encoded, 'base64').toString());
        assert.deepEqual(file.pages[file.active], data.pages[data.active]);
        await page.evaluate(() => (window.CYBApp || window.CYBHarmony).share());
        await page.waitForFunction(() => window.events.some(x => x.type === 'share'));
        const text = await page.evaluate(() => window.events.find(x => x.type === 'share').data.text);
        assert.ok(text.includes(link.origin) && !text.includes('127.0.0.1'));
      }
      assert.equal(await page.evaluate(() => window.CYBStudio.back()), true);
      assert.deepEqual(errors, []);
      console.log('PASS', platform, site.source, 'studio');
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
