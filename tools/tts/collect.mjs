// Gom mọi câu giọng đọc của HÓA LAB bằng cách chạy "Xem mẫu" từng bài trong trình duyệt không giao diện.
// Kết quả: tools/tts/texts.json = [{k, text}] (k = mã file, text = câu đã chuyển sang cách đọc tiếng Việt).
// Chạy: node tools/tts/collect.mjs [--only id1,id2] [--par 4]   (câu không phụ thuộc giọng; giọng chọn ở synth.mjs)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {chromium} from 'playwright';
const ROOT=process.cwd(),arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null;};
const PAR=+(arg('--par')||4),ONLY=arg('--only'),TIMEOUT=+(arg('--timeout')||420);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png','.svg':'image/svg+xml','.css':'text/css'};
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';const p=path.join(ROOT,f);
 if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const URL0=`http://127.0.0.1:${srv.address().port}/index.html`;
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
const HOOK=`(()=>{window.__said=[];const t=setInterval(()=>{if(typeof LabVoice!=='undefined'&&LabVoice.say&&!LabVoice.__hooked){LabVoice.__hooked=1;const o=LabVoice.say;LabVoice.on=true;
 LabVoice.say=function(text,kind){try{window.__said.push({text:String(text),kind:String(kind)});}catch(e){}return o.apply(this,arguments);};LabVoice.pump=function(){this.queue=[];};clearInterval(t);}},20);})();`;
async function newPage(){const pg=await browser.newPage({viewport:{width:1400,height:1000}});await pg.addInitScript(HOOK);
 await pg.addInitScript(()=>{try{localStorage.setItem('hoalab-view-mode','2d');localStorage.setItem('hoalab-voice','on');}catch(e){}});
 await pg.goto(URL0);await pg.waitForFunction(()=>typeof selectLesson==='function'&&typeof LabVoice!=='undefined'&&LabVoice.__hooked,null,{timeout:60000});return pg;}
const pg0=await newPage();
const ids=ONLY?ONLY.split(','):await pg0.evaluate(()=>[10,11,12].flatMap(g=>lessonIdsForGrade(g)));
const said=[];let done=0;const fails=[];
async function runLesson(pg,id){await pg.evaluate(()=>{window.__said=[];});
 await pg.evaluate(id=>{selectLesson(id);document.getElementById('libraryClose')?.click();},id);await pg.waitForTimeout(1200);
 const btn=pg.locator('button:has-text("Xem mẫu")').first();await btn.click({timeout:15000});
 const t0=Date.now();let seen=false;
 while(Date.now()-t0<TIMEOUT*1000){await pg.waitForTimeout(1000);
  const st=await pg.evaluate(()=>{try{if(typeof state==='object'&&state)state.demoPace=6;}catch(e){}const sc=typeof liveLab!=='undefined'?liveLab?.scene:null;const d=!!(sc&&sc.demoing);
   const panel=document.querySelector('.ww-demo')?.textContent||document.getElementById('workshopDemo')?.textContent||'';return {d,end:/hoàn tất/i.test(panel)&&!d};});
  if(st.d)seen=true;if((seen&&!st.d)||st.end)break;}
 await pg.waitForTimeout(800);
 /* câu bật giọng đọc và gợi ý đầu bài */
 const got=await pg.evaluate(()=>window.__said);if(!seen)fails.push(id);
 for(const x of got)said.push({...x,id});done++;process.stdout.write(`\r${done}/${ids.length} ${id}            `);}
const queue=[...ids];const pages=[pg0];for(let i=1;i<PAR;i++)pages.push(await newPage());
await Promise.all(pages.map(async pg=>{while(queue.length){const id=queue.shift();try{await runLesson(pg,id);}catch(e){fails.push(id+': '+e.message.split('\n')[0]);}}}));
/* Lấy mọi câu xuất hiện khi chạy xem mẫu (bước, gợi ý, trạng thái). Câu có số đo khác với lượt mẫu (học sinh tự thao tác) sẽ đọc bằng giọng máy. */
const EXTRA=['Xin chào, đây là giọng đọc hướng dẫn thí nghiệm.'].map(text=>({text,kind:'step',id:'_chung'}));
/* v0.42: lời Giới thiệu bài (đọc theo từng mục) + lời kết luận cuối lượt mẫu của mọi bài */
const intro=await pg0.evaluate(ids=>typeof LabIntro==='undefined'?[]:ids.flatMap(id=>[...LabIntro.texts(id).map(text=>({text,kind:'intro',id})),{text:LabIntro.conclusion(id),kind:'step',id}]),ids);
/* chỉ giữ câu thực sự được đọc: bước, kết luận, giới thiệu; gợi ý không chứa số đo (học sinh tự làm). Bỏ câu trạng thái. */
const keep=[...EXTRA,...intro,...said.filter(x=>x.text&&x.text.length<=600&&x.kind!=='tag'&&!(x.kind==='hint'&&/\d/.test(x.text)))];
const out=await pg0.evaluate(list=>{const m=new Map();for(const x of list){const text=LabVoice.cloudText(x.text);if(!text)continue;const k=LabVoice.cloudKey(x.text);if(!m.has(k))m.set(k,{k,text,kind:x.kind,id:x.id});}return [...m.values()];},keep);
out.sort((a,b)=>a.k.localeCompare(b.k));
fs.writeFileSync(path.join(ROOT,'tools/tts/texts.json'),JSON.stringify({count:out.length,chars:out.reduce((s,x)=>s+x.text.length,0),items:out},null,1));
console.log(`\nĐã gom ${said.length} lượt đọc → ${out.length} câu khác nhau, ${out.reduce((s,x)=>s+x.text.length,0)} kí tự. Bài chưa chạy hết xem mẫu: ${fails.length?fails.join(', '):'không'}`);
await browser.close();srv.close();
