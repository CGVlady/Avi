// compare two runs written by ab.cjs: node compare.cjs <tagA> <tagB> [-v]   (reads $OUT, default ./out)
const fs=require('fs'),path=require('path'),cp=require('child_process');const [ta,tb,...fl]=process.argv.slice(2);const V=fl.includes('-v');
const OUTD=process.env.OUT||path.join(process.cwd(),'out');const L=(t)=>JSON.parse(fs.readFileSync(path.join(OUTD,t+'.json'),'utf8'));const a=L(ta),b=L(tb);
const J=(x)=>JSON.stringify(x);let diffs=0;const res=[];
const row=(what,same,detail='')=>{if(!same)diffs++;res.push(`${same?'  same':'  DIFF'}  ${what}${detail?'  '+detail:''}`)};
// volatile: inline style numbers, and the music sign's five bars (they move with the sound)
const maskStyle=(h)=>h.replace(/style="[^"]*"/g,(m)=>m.replace(/-?\d+(\.\d+)?(e-?\d+)?/g,'#')).replace(/d="M3 [\d.]+V[\d.]+M7\.5 [\d.]+V[\d.]+M12 [\d.]+V[\d.]+M16\.5 [\d.]+V[\d.]+M21 [\d.]+V[\d.]+"/g,'d="BARS"');
// the two programs are spelled differently (names); they are compared elsewhere, not as DOM text
const noScript=(h)=>h.replace(/<script>[\s\S]*?<\/script>/g,'<script>…</script>');
const maskCon=(s)=>s.replace(/0x[0-9a-f]+/g,'0x#');
const first=(x,y)=>{let i=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;return i};
const ms=(arr)=>{const m={};for(const x of arr)m[x]=(m[x]||0)+1;return m};
const msd=(x,y)=>{const A=ms(x),B=ms(y),o=[];for(const k of new Set([...Object.keys(A),...Object.keys(B)]))if((A[k]||0)!==(B[k]||0))o.push(`${k} ${A[k]||0}/${B[k]||0}`);return o};
console.log(`== ${ta}  vs  ${tb}   (${a.dev} ${a.mode}${a.reduced?' reduced':''} flow ${a.flow})`);
// 1 shaders
const sa=a.shaders.map(s=>s.t+'\n'+s.src),sb=b.shaders.map(s=>s.t+'\n'+s.src);const setA=new Set(sa),setB=new Set(sb);
row(`shaders compiled: ${sa.length}/${sb.length}, distinct ${setA.size}/${setB.size}, bytes ${sa.join('').length}/${sb.join('').length}`,J([...setA].sort())===J([...setB].sort()),`ordered-identical=${J(sa)===J(sb)} onlyA=${[...setA].filter(x=>!setB.has(x)).length} onlyB=${[...setB].filter(x=>!setA.has(x)).length}`);
// 2 console etc
const ca=a.console.map(maskCon),cb=b.console.map(maskCon);
row(`console messages ${ca.length}/${cb.length} (errors ${ca.filter(x=>x.startsWith('error')).length}/${cb.filter(x=>x.startsWith('error')).length}, warnings ${ca.filter(x=>x.startsWith('warning')).length}/${cb.filter(x=>x.startsWith('warning')).length})`,msd(ca,cb).length===0,msd(ca,cb).slice(0,6).join(' | ').slice(0,500));
row(`page errors ${a.pageerrors.length}/${b.pageerrors.length}`,J(a.pageerrors.map(x=>x.split('\n')[0]))===J(b.pageerrors.map(x=>x.split('\n')[0])),a.pageerrors.concat(b.pageerrors).map(x=>x.split('\n')[0]).slice(0,4).join(' | '));
row(`failed requests ${a.failed.length}/${b.failed.length}`,msd(a.failed,b.failed).length===0,msd(a.failed,b.failed).slice(0,6).join(' | '));
const bad=(r)=>r.responses.filter(x=>!/^(200|206|304) /.test(x));row(`responses not 200/206/304: ${bad(a).length}/${bad(b).length}`,msd(bad(a),bad(b)).length===0,bad(a).concat(bad(b)).slice(0,5).join(' | '));
const fi=first(a.requests,b.requests);row(`requests ordered ${a.requests.length}/${b.requests.length}`,J(a.requests)===J(b.requests),J(a.requests)===J(b.requests)?'':`first difference at #${fi}: ${a.requests[fi]} / ${b.requests[fi]}`);
row(`requests as a multiset`,msd(a.requests,b.requests).length===0,msd(a.requests,b.requests).slice(0,8).join(' | '));
const uq=(r)=>[...new Set(r.requests.map(x=>x.replace(/ range$/,'')))];row(`distinct URLs ${uq(a).length}/${uq(b).length}, first-seen order`,J(uq(a))===J(uq(b)),J(uq(a).slice().sort())===J(uq(b).slice().sort())?'(same set)':'onlyA: '+uq(a).filter(x=>!uq(b).includes(x)).slice(0,5).join(',')+' onlyB: '+uq(b).filter(x=>!uq(a).includes(x)).slice(0,5).join(','));
row(`flow error`,(a.flowError||'')===(b.flowError||''),(a.flowError||'')+(b.flowError||''));
row(`dialogs`,J(a.dialogs)===J(b.dialogs));
console.log(res.join('\n'));res.length=0;
console.log(`   opened(real ms) ${a.openedMs}/${b.openedMs}  opened(virtual ms) ${a.openedT&&Math.round(a.openedT)}/${b.openedT&&Math.round(b.openedT)}  steps ${a.steps.length}/${b.steps.length}`);
// 3 steps
const frozen=a.mode==='frozen';
const fields={
 html:(s)=>J(s.html),bodyAttrs:(s)=>J(s.bodyAttrs),bodyRaw:(s)=>noScript(s.body),bodyMasked:(s)=>maskStyle(noScript(s.body)),aria:(s)=>J(s.texts),text:(s)=>s.innerText,title:(s)=>s.title,hash:(s)=>s.hash,active:(s)=>J(s.active),
 canvas:(s)=>J(s.canvas.map(c=>[c.in,c.w,c.h,c.cw,c.ch])),dpr:(s)=>J([s.dpr,s.inner,s.canvas.map(c=>c.ratio)]),
 vcount:(s)=>J(s.vcount),videos:(s)=>J(s.videos.map(v=>J(v)).sort()),audio:(s)=>J(s.audio),gsap:(s)=>J(frozen?s.gsap:{...s.gsap,time:0}),
 storage:(s)=>J([s.ls,s.ss]).replace(/\d{12,}/g,'#'),glTex:(s)=>J(Object.keys(s.gl.tex).sort()),glTexCounts:(s)=>J(Object.entries(s.gl.tex).sort()),glViewports:(s)=>J(Object.keys(s.gl.vp).sort()),glExt:(s)=>J(s.gl.ext),glPrograms:(s)=>J([s.gl.shaders,s.gl.links]),ctx:(s)=>J(s.ctx),ctxKinds:(s)=>J([...new Set(s.ctx.map(c=>J(c)))].sort()),
 listeners:(s)=>J(Object.entries(s.listeners).sort()),globals:(s)=>J(s.newGlobals),layout:(s)=>s.lay.join('\n'),cssVars:(s)=>String(s.cssVars),missing:(s)=>J(s.missing||[]),cberrs:(s)=>J(s.cberrs),
 ...(frozen?{T:(s)=>String(s.T),draws:(s,p)=>String(s.gl.draws-(p?p.gl.draws:0)),uniformCalls:(s,p)=>String(s.gl.uni-(p?p.gl.uni:0)),uniformHash:(s)=>String(s.gl.uh),timers:(s,p)=>J(Object.fromEntries(Object.entries(s.timers).map(([k,v])=>[k,v-(p?p.timers[k]:0)]))),random:(s,p)=>String(s.rnd-(p?p.rnd:0)),clockPending:(s)=>J(s.clockPending)}:{}),
};
const soft=new Set(frozen?[]:['bodyRaw','glTexCounts','cssVars','layout','ctx']);
const tally={};const n=Math.min(a.steps.length,b.steps.length);
for(let i=0;i<n;i++){const x=a.steps[i],y=b.steps[i];const d=[];for(const [k,f] of Object.entries(fields)){const p=f(x,a.steps[i-1]),q=f(y,b.steps[i-1]);tally[k]=tally[k]||[0,0];tally[k][1]++;if(p!==q){tally[k][0]++;d.push(k);if(V&&!soft.has(k)){const j=first(p,q);console.log(`      [${x.name}] ${k}: …${p.slice(Math.max(0,j-70),j+110).replace(/\n/g,'⏎')}  ≠  …${q.slice(Math.max(0,j-70),j+110).replace(/\n/g,'⏎')}`)}}}
 const info=`state=${x.bodyAttrs['data-state']}/${y.bodyAttrs['data-state']} look=${x.html['data-look']}/${y.html['data-look']} vid made ${x.vcount.made}/${y.vcount.made} playing ${x.vcount.playing}/${y.vcount.playing} gsap ${x.gsap&&x.gsap.all}/${y.gsap&&y.gsap.all} canvas ${x.canvas.map(c=>c.w+'x'+c.h).join('+')}/${y.canvas.map(c=>c.w+'x'+c.h).join('+')} ratio ${x.canvas.map(c=>c.ratio)[0]}/${y.canvas.map(c=>c.ratio)[0]}`+(frozen?` draws ${x.gl.draws}/${y.gl.draws} uh ${x.gl.uh===y.gl.uh?'=':'≠'}`:'');
 const hard=d.filter(k=>!soft.has(k));if(hard.length)diffs++;console.log(`  ${hard.length?'DIFF':'same'} step ${String(i).padStart(2)} ${x.name.padEnd(15)} ${info}${d.length?'  differs: '+d.join(','):''}`)}
if(a.steps.length!==b.steps.length){diffs++;console.log('  DIFF step count',a.steps.length,b.steps.length)}
console.log('   per field (steps differing / compared): '+Object.entries(tally).map(([k,[x,y]])=>`${k} ${x}/${y}`).join(', '));
// 5 screenshots
try{const out=cp.execFileSync('python3',['-I',path.join(__dirname,'imgdiff.py'),OUTD,ta,tb],{encoding:'utf8'});console.log(out.trimEnd())}catch(e){console.log('  (image diff failed)',String(e).slice(0,200))}
console.log(`== ${diffs} differing checks`);
