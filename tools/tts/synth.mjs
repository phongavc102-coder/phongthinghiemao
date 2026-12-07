// Tạo file MP3 bằng Google Cloud Text-to-Speech (Chirp 3 HD) cho các câu trong tools/tts/texts.json.
// Chỉ tạo câu còn thiếu; ghi audio/<mã>.mp3 và audio/index.json để HÓA LAB biết câu nào đã có giọng Google.
// Biến môi trường: GOOGLE_TTS_KEY (bắt buộc, lấy từ GitHub Secrets), TTS_MAX_CHARS (giới hạn kí tự mỗi lần chạy, mặc định 300000),
//                  TTS_RATE (tốc độ đọc, ví dụ 1.05; bỏ trống = mặc định), DRY_RUN=1 (chỉ đếm, không gọi API), PRUNE=1 (xoá MP3 không còn dùng).
import fs from 'node:fs';import path from 'node:path';
const ROOT=process.cwd(),AUDIO=path.join(ROOT,'audio'),T=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/tts/texts.json'),'utf8'));
const KEY=process.env.GOOGLE_TTS_KEY,MAX=+(process.env.TTS_MAX_CHARS||300000),DRY=process.env.DRY_RUN==='1',RATE=process.env.TTS_RATE?+process.env.TTS_RATE:null;
const VOICE=T.voice,LANG=VOICE.split('-').slice(0,2).join('-');
fs.mkdirSync(AUDIO,{recursive:true});
const have=new Set(fs.readdirSync(AUDIO).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4)));
const todo=T.items.filter(x=>!have.has(x.k));const need=todo.reduce((s,x)=>s+x.text.length,0);
console.log(`Giọng ${VOICE}: ${T.items.length} câu (${T.chars} kí tự), đã có ${T.items.length-todo.length}, cần tạo ${todo.length} câu = ${need} kí tự.`);
if(need>MAX){console.error(`Dừng: cần ${need} kí tự, vượt giới hạn TTS_MAX_CHARS=${MAX}. Tăng giới hạn nếu chắc chắn.`);process.exit(1);}
if(!DRY&&todo.length&&!KEY){console.error('Thiếu GOOGLE_TTS_KEY (thêm trong Settings → Secrets and variables → Actions).');process.exit(1);}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let made=0,used=0;const errors=[];
async function synth(x){const body={input:{text:x.text},voice:{languageCode:LANG,name:VOICE},audioConfig:{audioEncoding:'MP3',...(RATE?{speakingRate:RATE}:{})}};
 for(let a=0;a<5;a++){const r=await fetch('https://texttospeech.googleapis.com/v1/text:synthesize',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':KEY},body:JSON.stringify(body)});
  if(r.ok){const j=await r.json();fs.writeFileSync(path.join(AUDIO,x.k+'.mp3'),Buffer.from(j.audioContent,'base64'));made++;used+=x.text.length;return;}
  const msg=(await r.text()).slice(0,300);if(r.status===429||r.status>=500){await sleep(2000*(a+1));continue;}
  throw new Error(`HTTP ${r.status}: ${msg}`);}
 throw new Error('Thử lại 5 lần vẫn lỗi (quá tải hoặc vượt hạn mức).');}
if(!DRY){const q=[...todo];await Promise.all(Array.from({length:4},async()=>{while(q.length){const x=q.shift();try{await synth(x);}catch(e){errors.push(`${x.k} (${x.id}): ${e.message}`);if(/HTTP 40[13]/.test(e.message))q.length=0;}}}));}
/* danh sách file đang dùng */
const want=new Set(T.items.map(x=>x.k));
if(process.env.PRUNE==='1')for(const f of fs.readdirSync(AUDIO))if(f.endsWith('.mp3')&&!want.has(f.slice(0,-4)))fs.unlinkSync(path.join(AUDIO,f));
const files=fs.readdirSync(AUDIO).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4)).filter(k=>want.has(k)).sort();
fs.writeFileSync(path.join(AUDIO,'index.json'),JSON.stringify({voice:VOICE,updated:new Date().toISOString(),count:files.length,files}));
const report=`Đã tạo ${made} file (${used} kí tự). Hiện có ${files.length}/${T.items.length} câu có giọng Google.`+(errors.length?`\nLỗi ${errors.length} câu:\n- `+errors.slice(0,20).join('\n- '):'');
console.log(report);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Giọng đọc Google Chirp 3 HD\n\n'+report.replace(/\n/g,'\n\n')+'\n');
if(errors.length&&!made)process.exit(1);
