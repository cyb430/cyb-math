import fs from 'node:fs'
const { sites } = JSON.parse(fs.readFileSync('release/release.json'))
for (const entry of [
  ...sites.map((s) => 'sites/' + s.directory + '/index.html'),
  'work/cyb-personal-home/public/index.html',
  'work/cyb-math-download/src/index.ts',
]) {
  const before = fs.readFileSync(entry, 'utf8')
  const after = before
    .replace(/\n<style id="cyb-fqcc-volunteer-style">[\s\S]*?<\/style>\n/, '')
    .replace(/<aside class="cyb-fqcc-card"[^>]*>[\s\S]*?<\/aside>/, '')
    .replace(/<div class="cyb-fqcc-standalone"><a class="cyb-fqcc-volunteer"[^>]*>[^<]*<\/a><\/div>/, '')
    .replace(/<a class="cyb-fqcc-volunteer"[^>]*>[^<]*<\/a>/, '')
  if (/data-fqcc-volunteer|加入志愿计算/.test(after)) throw Error(entry)
  if (before !== after) fs.writeFileSync(entry, after)
}
