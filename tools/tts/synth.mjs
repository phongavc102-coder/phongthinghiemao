// Tạo file MP3 bằng Google Cloud Text-to-Speech (Chirp 3 HD) cho các câu trong tools/tts/texts.json, cho NHIỀU giọng.
// Mỗi giọng một thư mục: audio/<giọng>/<mã>.mp3; audio/index.json cho HÓA LAB biết giọng nào có những câu nào.
// Biến môi trường:
//   GOOGLE_TTS_KEY  (bắt buộc, lấy từ GitHub Secrets)
//   TTS_VOICES      danh sách giọng, phân cách dấu phẩy, ví dụ "Aoede,Kore,Leda,Despina" (giọng đầu là mặc định)
//   TTS_MAX_CHARS   giới hạn kí tự mỗi lần chạy (mặc định 400000)
//   TTS_RATE        tốc độ đọc, ví dụ 1.05 (bỏ trống = mặc định của Google)
//   DRY_RUN=1       chỉ đếm, không gọi API;  PRUNE=1  xoá MP3 và thư mục giọng không còn dùng
import fs from 'node:fs';import path from 'node:path';
const ROOT=process.cwd(),AUDIO=path.join(ROOT,'audio'),T=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/tts/texts.json'),'utf8'));
const KEY=process.env.GOOGLE_TTS_KEY,MAX=+(process.env.TTS_MAX_CHARS||400000),DRY=process.env.DRY_RUN==='1',RATE=process.env.TTS_RATE?+process.env.TTS_RATE:null;
const FEMALE=new Set(['Achernar','Aoede','Autonoe','Callirrhoe','Despina','Erinome','Gacrux','Kore','Laomedeia','Leda','Pulcherrima','Sulafat','Vindemiatrix','Zephyr']);
const names=(process.env.TTS_VOICES||'Aoede,Kore,Leda,Despina').split(',').map(x=>x.trim()).filter(Boolean).map(x=>x.replace(/^vi-VN-Chirp3-HD-/,''));
const VOICES=[...new Set(names)].map(n=>({short:n,name:'vi-VN-Chirp3-HD-'+n,dir:n.toLowerCase(),label:(FEMALE.has(n)?'Giọng nữ ':'Giọng nam ')+n}));
if(!VOICES.length){console.error('TTS_VOICES trống.');process.exit(1);}
const jobs=[];for(const v of VOICES){const dir=path.join(AUDIO,v.dir);fs.mkdirSync(dir,{recursive:true});const have=new Set(fs.readdirSync(dir).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4)));
 for(const x of T.items)if(!have.has(x.k))jobs.push({v,x});}
const need=jobs.reduce((s,j)=>s+j.x.text.length,0);
console.log(`${T.items.length} câu (${T.chars} kí tự) × ${VOICES.length} giọng (${VOICES.map(v=>v.short).join(', ')}). Cần tạo ${jobs.length} file = ${need} kí tự.`);
if(need>MAX){console.error(`Dừng: cần ${need} kí tự, vượt giới hạn TTS_MAX_CHARS=${MAX}. Giảm số giọng hoặc tăng giới hạn nếu chắc chắn.`);process.exit(1);}
if(!DRY&&jobs.length&&!KEY){console.error('Thiếu GOOGLE_TTS_KEY (thêm trong Settings → Secrets and variables → Actions).');process.exit(1);}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let made=0,used=0,stop=false;const errors=[];
async function synth({v,x}){const body={input:{text:x.text},voice:{languageCode:'vi-VN',name:v.name},audioConfig:{audioEncoding:'MP3',...(RATE?{speakingRate:RATE}:{})}};
 for(let a=0;a<5;a++){const r=await fetch('https://texttospeech.googleapis.com/v1/text:synthesize',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':KEY},body:JSON.stringify(body)});
  if(r.ok){const j=await r.json();fs.writeFileSync(path.join(AUDIO,v.dir,x.k+'.mp3'),Buffer.from(j.audioContent,'base64'));made++;used+=x.text.length;return;}
  const msg=(await r.text()).slice(0,300);if(r.status===429||r.status>=500){await sleep(2500*(a+1));continue;}
  throw new Error(`HTTP ${r.status}: ${msg}`);}
 throw new Error('Thử lại 5 lần vẫn lỗi (quá tải hoặc vượt hạn mức).');}
if(!DRY){const q=[...jobs];await Promise.all(Array.from({length:4},async()=>{while(q.length&&!stop){const j=q.shift();try{await synth(j);}catch(e){errors.push(`${j.v.short} · ${j.x.k} (${j.x.id}): ${e.message}`);if(/HTTP 40[013]/.test(e.message))stop=true;}}}));}
const want=new Set(T.items.map(x=>x.k));
if(process.env.PRUNE==='1'){const keepDirs=new Set(VOICES.map(v=>v.dir));
 for(const d of fs.readdirSync(AUDIO)){const p=path.join(AUDIO,d);if(fs.statSync(p).isDirectory()){if(!keepDirs.has(d))fs.rmSync(p,{recursive:true,force:true});else for(const f of fs.readdirSync(p))if(f.endsWith('.mp3')&&!want.has(f.slice(0,-4)))fs.unlinkSync(path.join(p,f));}
  else if(d.endsWith('.mp3'))fs.unlinkSync(p);}}
const voices=VOICES.map(v=>{const files=fs.readdirSync(path.join(AUDIO,v.dir)).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4)).filter(k=>want.has(k)).sort();return {name:v.name,label:v.label,dir:v.dir,count:files.length,files};});
fs.writeFileSync(path.join(AUDIO,'index.json'),JSON.stringify({default:VOICES[0].name,updated:new Date().toISOString(),voices}));
const report=`Đã tạo ${made} file (${used} kí tự).\n`+voices.map(v=>`- ${v.label}: ${v.count}/${T.items.length} câu`).join('\n')+(errors.length?`\n\nLỗi ${errors.length} câu (tối đa 20 dòng):\n- `+errors.slice(0,20).join('\n- '):'');
console.log(report);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Giọng đọc Google Chirp 3 HD\n\n'+report+'\n');
if(errors.length&&!made)process.exit(1);
