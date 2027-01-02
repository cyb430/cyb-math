import { strict as assert } from 'node:assert';
import { stripTypeScriptTypes } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const source = fs.readFileSync('work/cyb-math-harmony/entry/src/main/ets/model/Exact.ets','utf8');
const { compute } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const vectors = [
  ['1/3+0.25','7/12'], ['-2^2','-4'],['(-2)^2','4'], ['2^3^2','512'], ['2^-3','1/8'],
  ['-2^-3','-1/8'],['0.1+0.2','3/10'],['.50+1.','3/2'],[' 4 ÷ (2 × 5) ','2/5'],
  ['3·2−1','5'],['(5-7)%','-1/50'],['1+2*3','7'],['1/2/3','1/6'],['12.5%×80','10'],
  ['9007199254740993-9007199254740992','1'],['(-3)^3','-27'], ['(3/4)^-2','16/9'],
  ['1,3,-5,2','n = 4    Σ = 1\nx̄ = 1/4    Med = 3/2\nmin = -5    max = 3'],
  ['1/2，1；.25','n = 3    Σ = 7/4\nx̄ = 7/12    Med = 1/2\nmin = 1/4    max = 1'],
  ['1/(3-3)','!zero'],['0^-1','!zero'],['0^0','!syntax'],['2^0.5','!limit'],['2^65','!limit'],
  ...['1,','.', '1 2','1..2', '5+','(1+2', ')3(','()','2(4)','2**2','3%%','sin(3)'].map(v=>[v,'!syntax']),
  ['('.repeat(33)+'1'+')'.repeat(33),'!limit'],['8'.repeat(257),'!limit'],['1,'.repeat(128)+'0','!limit'],
];
for(let i=1;i<=180;i++) {
  let n = BigInt(i*i-457), d = BigInt(3*i+1);
  let a = n<0n?-n:n, b = d;
  while(b) [a,b]=[b,a%b];
  vectors.push([String(i)+'^2/(3*'+i+'+1)-457/'+d, String(n/a)+(d===a?'':'/'+(d/a))]);
}
for(const [input, expected] of vectors) {
  let result;
  try { result = compute(input); } catch(e) { result = '!'+e.message; }
  assert.equal(result,expected,input);
}
const dir = path.resolve('test-results/apps/vectors');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'cases.txt'),vectors.map(([input,result])=>input+'|'+result.replaceAll('\n','~')).join('\n'));
console.log('PASS ArkTS arithmetic source', vectors.length);
