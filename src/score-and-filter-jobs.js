// n8n Code node: Run Once for All Items
const MIN_SCORE = 65;
const batches = $('Batch Job Listings').all();
const outputs = $input.all();
const originals = new Map();
const expected = new Set();
const warnings = [];
const fail = message => { throw new Error(message); };

const requirementsCaps = { satisfied: 100, mostlySatisfied: 100, partial: 79, insufficient: 64, unknown: 84 };
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function parseArray(value, where) {
  let parsed;
  try { parsed = typeof value === 'string' ? JSON.parse(value) : value; }
  catch (e) { fail(`${where}: JSON parse error: ${e.message}`); }
  if (!Array.isArray(parsed)) fail(`${where}: JSON配列ではありません`);
  return parsed;
}
function enumCheck(value, table, where) {
  if (typeof value !== 'string' || !own(table,value)) fail(`${where}: 不正な列挙値 ${value}`);
}
function validate(job) {
  const id = job.jobId;
  for (const [key,max] of [['taskFit',25],['skillFit',25],['strategicInterest',10]]) {
    if (!Number.isInteger(job[key]) || job[key]<0 || job[key]>max) fail(`${id}: ${key} が範囲外`);
  }
  enumCheck(job.requirementsFit, requirementsCaps, `${id}.requirementsFit`);
  if (typeof job.employmentConditions !== 'string') fail(`${id}: employmentConditions が不正`);
  for (const key of ['matchReasons','concerns','questionsForJobSite']) {
    if (!Array.isArray(job[key]) || job[key].some(v=>typeof v!=='string'||!v.trim())) fail(`${id}: ${key} が不正`);
    if (job[key].length>3) { warnings.push(`${id}: ${key} を3件に制限`); job[key]=job[key].slice(0,3); }
    if (key==='matchReasons' && job[key].length===0) warnings.push(`${id}: 合う理由が空`);
  }
}
// 入力に含まれる求人だけを評価対象とし、バッチ単位で照合する。
if (outputs.length !== batches.length) fail(`バッチ数不一致: 入力=${batches.length}, 出力=${outputs.length}`);
const expectedBatches = batches.map((item,i)=>{
  const b=item.json;
  const jobs=parseArray(b.context,`入力バッチ${i+1}`);
  const ids=new Set();
  for (const job of jobs) {
    const id=job.求人ID;
    if (typeof id!=='string'||!id.trim()||expected.has(id)) fail(`入力求人ID不正・重複: ${id}`);
    ids.add(id); expected.add(id); originals.set(id,job);
  }
  if (b.jobCount!==ids.size || !Array.isArray(b.jobIds) || b.jobIds.length!==ids.size || b.jobIds.some(id=>!ids.has(id)) || new Set(b.jobIds).size!==ids.size) fail(`入力バッチ${i+1}: メタデータ不一致`);
  return ids;
});
const seen=new Set();
const evaluated=[];
for (let i=0;i<outputs.length;i++) {
  const jobs=parseArray(outputs[i].json.output,`出力バッチ${i+1}`);
  const ids=expectedBatches[i];
  const local=new Set();
  for (const job of jobs) {
    if (!object(job)||typeof job.jobId!=='string'||!ids.has(job.jobId)) fail(`出力バッチ${i+1}: 想定外の求人ID ${job?.jobId}`);
    if (seen.has(job.jobId)) fail(`評価結果の重複: ${job.jobId}`);
    validate(job); seen.add(job.jobId); local.add(job.jobId); evaluated.push(job);
  }
  const missing=[...ids].filter(id=>!local.has(id));
  if (missing.length) fail(`バッチ${i+1}: 評価漏れ ${missing.join(', ')}`);
}
if (seen.size!==expected.size) fail('評価件数不一致');

function recommendation(score,fit) {
  if (score<MIN_SCORE || fit==='insufficient') return '対象外';
  if (fit==='partial'||fit==='unknown') return '条件確認';
  return score>=85?'強く応募候補':score>=75?'応募候補':'条件確認';
}
const bullet = arr=>arr.map(s=>`・${s.trim()}`).join('\n');
const extract = (body,label) => (String(body??'').match(new RegExp(`^${label}[：:][ \t]*([^\\r\\n]*)`,'m'))?.[1]??'').trim();
const now=new Date().toISOString();
const result=[];
for (const job of evaluated) {
  // 公開用の評価ポリシー：業務40点、スキル40点、志向20点。
  // 勤務条件は表示のみ。必須要件による上限制御は維持する。
  const baseScore = job.taskFit * 40 / 25 + job.skillFit * 40 / 25 + job.strategicInterest * 20 / 10;
  const score = Math.round(Math.max(0, Math.min(100, baseScore, requirementsCaps[job.requirementsFit])));
  const verdict=recommendation(score,job.requirementsFit);
  if(verdict==='対象外') continue;
  const original=originals.get(job.jobId);
  result.push({json:{
    求人ID:job.jobId,
    求人タイトル:original.求人タイトル??'',
    職業:original.職業??original.職種??extract(original.求人本文,'職種'),
    スコア:score,
    判定:verdict,
    稼働条件:job.employmentConditions.trim() || '記載なし',
    報酬:original.報酬??extract(original.求人本文,'報酬'),
    合う理由:bullet(job.matchReasons),
    懸念点:bullet(job.concerns),
    求人サイト確認事項:bullet(job.questionsForJobSite),
    取得日時:now,
  }});
}
result.sort((a,b)=>b.json.スコア-a.json.スコア);
for(const warning of warnings) console.warn(warning);
console.log(`評価: ${evaluated.length}件 / 保存対象: ${result.length}件 / 除外: ${evaluated.length-result.length}件`);
return result;
