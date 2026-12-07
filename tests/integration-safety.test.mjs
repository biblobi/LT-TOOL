import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('every inline script parses, including market configuration',()=>{
 for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) new vm.Script(m[1]);
});
test('Japan cannot fall through to US fulfillment fees',()=>{
 assert.match(html,/if \(country === 'JP'\) \{/);
 assert.match(html,/getJpFbaMetrics\(dimensionsCm, weightKg, priceJpy\)/);
 assert.doesNotMatch(html,/country === 'MX' \|\| country === 'EU' \|\| country === 'UK' \|\| country === 'JP'/);
 assert.match(html,/<option value="JP">/);
 assert.match(html,/JP: \{/);
});
function extract(name) {
 const start=html.indexOf(`    function ${name}(`);
 const end=html.indexOf('\n    function ',start+1);
 return html.slice(start,end);
}
test('low price fee uses explicit valid prices and respects the $10 boundary',()=>{
 const configSource=html.match(/const DEFAULT_FEE_CONFIG = ([\s\S]*?);\r?\n    const FEE_CONFIG_KEY/)?.[1];
 assert.ok(configSource,'missing default fee configuration');
 const feeConfig=vm.runInNewContext(`(${configSource})`);
 const fee=vm.runInNewContext(extract('estimateFbaFee')+';estimateFbaFee',{FEE_CONFIG:feeConfig});
 const standard='\u6807\u51c6\u4ef6';
 assert.equal(fee(standard,0.25,9.89),2.91);
 assert.equal(fee(standard,0.25,9.99),2.91);
 for(const p of [10,10.01,undefined,null,'',0,-1,NaN]) assert.equal(fee(standard,0.25,p),3.73);
 assert.equal(fee('\u5927\u53f7\u5927\u4ef6',2,9),8.96);
 feeConfig.fulfillment.categories.standard.under10.stdBrackets[0][1]=2.77;
 assert.equal(fee(standard,0.25,9.89),2.77);
});
test('monthly totals execute safely and convert CNY-base exchange rates correctly',()=>{
 const el={textContent:''};
 const context={document:{getElementById:()=>el},liveRates:{CNY:1,USD:1/7.2},fmtNumber:String,rmbMoney:(v,fx)=>(v*fx).toFixed(2)};
 const render=vm.runInNewContext(extract('setProfitTotalMetric')+';setProfitTotalMetric',context);
 render('total',10,7.2,0); assert.doesNotMatch(el.textContent,/USD/);
 render('total',10,7.2,100); assert.match(el.textContent,/USD 1000.00/);
});
function loadSensitiveCore(){
 const source=html.match(/<script>\s*\/\* 敏感词检测：可独立测试的核心逻辑 \*\/([\s\S]*?)<\/script>/)?.[1];
 assert.ok(source,'missing sensitive core script');
 const context=vm.createContext({});
 vm.runInContext(source+'\nglobalThis.SensitiveCore = SensitiveCore;',context);
 return context.SensitiveCore;
}
test('sensitive matcher normalizes case, whitespace and hyphen variants',()=>{
 const core=loadSensitiveCore();
 const words=[{term:'Anti-Bacterial',note:'杀菌宣称',replacement:'cleaning'},
              {term:'good deal',note:'夸大营销',replacement:'good value'}];
 const hits=core.findMatches([{label:'文本输入',text:'An anti bacterial mat and a GOOD   DEAL today.'}],words,{ignoreCase:true});
 assert.equal(hits.length,2);
 assert.equal(hits.map(hit=>hit.term).join('|'),'Anti-Bacterial|good deal');
 assert.equal(hits[1].matched,'GOOD   DEAL');
 const strict=core.findMatches([{label:'文本输入',text:'Anti-Bacterial'}],words,{ignoreCase:false,wholeWord:true});
 assert.equal(strict.length,1);
 assert.equal(core.findMatches([{label:'文本输入',text:'unAntiBacterialx'}],words,{ignoreCase:false,wholeWord:true}).length,0);
});
test('sensitive matcher prefers the longest term and never overlaps',()=>{
 const core=loadSensitiveCore();
 const words=[{term:'best',note:'',replacement:''},{term:'best seller',note:'',replacement:'top seller'}];
 const hits=core.findMatches([{label:'文本输入',text:'best seller award'}],words,{ignoreCase:true});
 assert.equal(hits.length,1);
 assert.equal(hits[0].term,'best seller');
});
test('sensitive replacements respect placeholders and clean docs preserve untouched text',()=>{
 const core=loadSensitiveCore();
 const docs=[{label:'文本输入',text:'Use cheap parts.'}];
 const hits=core.findMatches(docs,[{term:'cheap',note:'价格宣称',replacement:'affordable'}],{ignoreCase:true});
 assert.equal(core.effectiveReplacement(hits[0],'无'),'affordable');
 assert.equal(core.effectiveReplacement({replacement:'(严禁使用)'},'无'),'无');
 assert.equal(core.effectiveReplacement({replacement:''}),'无');
 assert.equal(core.cleanDocs(docs,hits,'无')[0].text,'Use affordable parts.');
});
test('sensitive highlight escapes markup and risk inference labels high-risk terms',()=>{
 const core=loadSensitiveCore();
 const hit={start:4,end:9,term:'<img>',note:'侵权'};
 const htmlOut=core.highlightHtml('<b>test</b>',[hit]);
 assert.match(htmlOut,/&lt;b&gt;/);
 assert.match(htmlOut,/<mark class="sensitive-mark"/);
 assert.equal(core.inferRisk({note:'商标侵权',replacement:'(严禁使用)'}),'high');
 assert.equal(core.inferRisk({note:'疾病宣称',replacement:'support'}),'mid');
 assert.equal(core.inferCategory({note:'FIFRA 农药宣称',term:'pesticide'}),'农药与杀菌');
});
test('sensitive module is reachable and embedded dictionary reflects the curated word list',()=>{
 assert.match(html,/<button class="nav-btn" title="敏感词检测 \/ 文案合规" onclick="switchTab\('sensitive'\)">/);
 assert.match(html,/<div id="module-sensitive" class="container converter-home">/);
 const raw=html.match(/const SENSITIVE_DEFAULT_RAW = (\[[\s\S]*?\]);\r?\n    const SENSITIVE_ADDED_RAW/)?.[1];
 assert.ok(raw,'missing embedded sensitive dictionary');
 const dictionary=vm.runInNewContext('('+raw+')');
 assert.equal(dictionary.length,675);
 assert.equal(dictionary[0].join('|'),'Emoji|Emoji表情；有版权保护(商业使用需授权)|Emoticon / Smiley face');
 const terms=dictionary.map(row=>row[0]);
 assert.ok(!terms.includes('LED'),'LED should be removed');
 assert.ok(!terms.includes('SM'),'SM should be removed');
 const addedRaw=html.match(/const SENSITIVE_ADDED_RAW = (\[[\s\S]*?\]);\r?\n    const SENSITIVE_DEFAULT/)?.[1];
 assert.ok(addedRaw,'missing added word list');
 const added=vm.runInNewContext('('+addedRaw+')');
 assert.equal(added.length,41);
 assert.ok(added.some(row=>row[0]==='Resistant to dust mites'&&row[2]==='删除未经许可的防螨宣称'));
 assert.ok(added.some(row=>row[0]==='30% more powerful'&&row[2]==='提供测试依据'));
 assert.ok(added.some(row=>row[0]==='Eliminate wrinkles'&&row[2].includes('Reduce the appearance of wrinkles')));
 assert.match(html,/value="无"/);
});
test('sensitive library stays fully visible, defaults to enabled and only appends imports',()=>{
 assert.match(html,/id="sensitiveSelectAll" type="checkbox" checked onchange="sensitiveToggleAll\(this\.checked\)"/);
 assert.match(html,/id="sensitiveBulkTerms" class="sensitive-textarea sensitive-bulk"/);
 assert.match(html,/window\.sensitiveAddBulk = function/);
 assert.doesNotMatch(html,/sensitiveVisible|sensitiveLoadMore|sensitiveShowMore/);
 assert.match(html,/const checked = word\.enabled !== false \? ' checked' : '';/);
 assert.match(html,/sensitiveWords = sensitiveWords\.concat\(fresh\);/);
 assert.match(html,/现有词条未删除/);
 assert.match(html,/sensitiveSetSelectedEnabled/);
 assert.doesNotMatch(html,/window\.sensitiveDeleteSelected/);
 assert.match(html,/\['led', 'sm'\]/);
 assert.match(html,/SENSITIVE_MIGRATION_KEY/);
});


