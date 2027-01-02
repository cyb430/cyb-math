import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import worker from '../../work/cyb-math-download/src/index.ts';

const release=JSON.parse(await fs.readFile(new URL('../../release/release.json',import.meta.url),'utf8'));
const env={BAIDU_SHARE_URL:release.baidu.url,BAIDU_EXTRACT_CODE:release.baidu.code};
const results=[];
async function check(name,action){try{await action();results.push({name,passed:true})}catch(error){results.push({name,passed:false,error:error.stack})}console.log(`${results.at(-1).passed?'PASS':'FAIL'} ${name}`)}
async function fetchLocal(route,headers={},method='HEAD'){return worker.fetch(new Request('http://localhost'+route,{method,headers}),env)}
for(const item of release.artifacts){
  const route='/files/'+item.fileName,etag=`"sha256-${item.sha256}"`;
  await check(item.id+': download, ranges, cache and resume',async()=>{
    let response=await fetchLocal(route);assert.equal(response.status,200);assert.equal(Number(response.headers.get('Content-Length')),item.bytes);assert.equal(response.headers.get('ETag'),etag);
    response=await fetchLocal(route,{Range:'bytes=0-15'});assert.equal(response.status,206);assert.equal(response.headers.get('Content-Length'),'16');assert.equal(response.headers.get('Content-Range'),`bytes 0-15/${item.bytes}`);
    response=await fetchLocal(route,{Range:'bytes=-32'});assert.equal(response.status,206);assert.equal(response.headers.get('Content-Length'),'32');
    response=await fetchLocal(route,{Range:`bytes=${item.bytes}-`});assert.equal(response.status,416);
    response=await fetchLocal(route,{Range:'bytes=0-3,8-9'});assert.equal(response.status,416);
    response=await fetchLocal(route,{Range:'bytes=0-15','If-Range':'"different-version"'});assert.equal(response.status,200);assert.equal(Number(response.headers.get('Content-Length')),item.bytes);
    response=await fetchLocal(route,{'If-None-Match':`W/${etag}`});assert.equal(response.status,304);
  });
}
await check('Previous download links point to the archived release',async()=>{
  for (const name of ['CYB-Math-1.0.6-x64-Setup.exe','CYB-Math-1.0.6-x64-Portable.exe','CYB-Math-Android-1.0.5.apk','CYB-Math-Source-2026-09-28.zip']) {
    const response=await fetchLocal('/files/'+name);
    assert.equal(response.status,302);
    assert.equal(response.headers.get('Location'),'https://github.com/cyb430/cyb-math/releases/download/v2026.09.28/'+name);
  }
});
await check('Routes reject unsafe or unsupported requests',async()=>{
  assert.equal((await fetchLocal('/files/%ZZ')).status,400);
  assert.equal((await fetchLocal('/files/../missing')).status,404);
  assert.equal((await fetchLocal('/__chunks/windows-setup/000.part')).status,404);
  assert.equal((await fetchLocal('/',{},'POST')).status,405);
});
await check('Three-language download page and truthful mirror metadata',async()=>{
  const harmonyLabels={
    'zh-Hans':['鸿蒙版 · 工程预览','尚未开放安装','已完成','待完成','查看 GitHub 最新源码'],
    'zh-Hant':['鴻蒙版 · 工程預覽','尚未開放安裝','已完成','待完成','查看 GitHub 最新原始碼'],
    en:['HarmonyOS NEXT · Engineering preview','Not yet installable','Complete','Pending','View latest source on GitHub'],
  };
  for(const lang of ['zh-Hans','zh-Hant','en']){
    const response=await fetchLocal('/?lang='+lang,{},'GET'),html=await response.text();
    assert.equal(response.status,200);assert.ok(html.includes('2026-09-24'),'Old mirror date must not change without an actual mirror update');
    for(const item of release.artifacts)assert.ok(html.includes(item.fileName)&&html.includes(item.sha256));
    for(const label of harmonyLabels[lang])assert.ok(html.includes(label),`${lang}: missing ${label}`);
    assert.ok(html.includes('data-cyb-harmony-progress'));
    assert.ok(html.includes('https://github.com/cyb430/cyb-math/tree/main/work/cyb-math-harmony'));
    assert.equal((html.match(/class="release-card /g)||[]).length,4);
    assert.ok(!html.includes('href="/files/CYB-Math-Harmony'),'Unsigned HAP must not be linked as a release');
    assert.ok(response.headers.get('Content-Security-Policy').includes("connect-src 'none'"));
  }
});
const base=process.env.CYB_DOWNLOAD_TEST_URL;
if(base)for(const item of release.artifacts)await check(item.id+': actual Worker transfer and boundary resume',async()=>{
  const url=base+'/files/'+item.fileName,response=await fetch(url);assert.equal(response.status,200);
  const data=Buffer.from(await response.arrayBuffer());assert.equal(data.length,item.bytes);assert.equal(crypto.createHash('sha256').update(data).digest('hex').toUpperCase(),item.sha256);
  const start=Math.min(item.bytes-100,16*1024*1024-10),end=Math.min(item.bytes-1,start+99);
  const partial=await fetch(url,{headers:{Range:`bytes=${start}-${end}`,'If-Range':`"sha256-${item.sha256}"`}});assert.equal(partial.status,206);assert.deepEqual(Buffer.from(await partial.arrayBuffer()),data.subarray(start,end+1));
});
await fs.mkdir('test-results/ux',{recursive:true});await fs.writeFile('test-results/ux/downloads.json',JSON.stringify({passed:results.every(result=>result.passed),actualWorker:Boolean(base),results},null,2));
if(results.some(result=>!result.passed))process.exitCode=1;
