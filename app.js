const DB='smriti-local-library',STORE='files',PROJECTS='projects';
let db,projects=[],activeFilter='all',pdfjsPromise;
const $=id=>document.getElementById(id);
const norm=s=>(s||'').normalize('NFC');

const ICONS={ssc:'./icons/icon-192.png',smriti:'./icons/icon-blue-192.png'};
const BARS={ssc:'#17492f',smriti:'#14306b'};
function applyTheme(t){
  document.documentElement.dataset.theme=t;
  document.querySelector('link[rel=icon]').href=ICONS[t];
  document.querySelector('.logo img').src=ICONS[t];
  document.querySelector('meta[name=theme-color]').content=BARS[t];
  try{localStorage.setItem('smriti-theme',t)}catch(e){}
}
applyTheme(document.documentElement.dataset.theme==='smriti'?'smriti':'ssc');
$('themeBtn').onclick=()=>applyTheme(document.documentElement.dataset.theme==='ssc'?'smriti':'ssc');
function openDB(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open(DB,2);
    r.onupgradeneeded=()=>{
      const d=r.result;
      if(!d.objectStoreNames.contains(STORE)){
        d.createObjectStore(STORE,{keyPath:'id',autoIncrement:true}).createIndex('name','name');
      }
      if(!d.objectStoreNames.contains(PROJECTS)){
        d.createObjectStore(PROJECTS,{keyPath:'id',autoIncrement:true});
      }
    };
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);
  });
}
const store=(m='readonly')=>db.transaction(STORE,m).objectStore(STORE);
const projectStore=(m='readonly')=>db.transaction(PROJECTS,m).objectStore(PROJECTS);
const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
const allFiles=()=>req(store().getAll());
const allProjects=()=>req(projectStore().getAll());
const put=f=>req(store('readwrite').put(f));
const add=f=>req(store('readwrite').add(f));
const addProject=p=>req(projectStore('readwrite').add(p));
const remove=id=>req(store('readwrite').delete(id));

function fmt(n){
  if(n<1024)return n+' B';
  if(n<1048576)return (n/1024).toFixed(1)+' KB';
  return (n/1048576).toFixed(2)+' MB';
}
function cat(f){
  let t=(f.type||'').toLowerCase(),n=f.name.toLowerCase();
  if(t.startsWith('image/')||/\.(jpg|jpeg|png|gif|webp|heic)$/.test(n))return 'image';
  if(t.startsWith('audio/')||/\.(mp3|wav|m4a|ogg)$/.test(n))return 'audio';
  if(t.includes('pdf')||/\.(pdf|doc|docx|txt|rtf|odt)$/.test(n))return 'document';
  return 'other';
}
const ico=c=>c==='image'?'🖼️':c==='audio'?'🎧':c==='document'?'📄':'📦';
const fileProjects=f=>Array.isArray(f.projectIds)?f.projectIds:(f.projectId==null?[]:[f.projectId]);
function projectNames(f){
  let names=fileProjects(f).map(id=>projects.find(p=>p.id===Number(id))).filter(Boolean).map(p=>p.name);
  return names.length?names.join(', '):'Unassigned';
}
function excerpt(t,q){
  t=norm(t);q=norm(q);
  let i=t.toLocaleLowerCase().indexOf(q.toLocaleLowerCase());
  if(i<0)return '';
  let m=[...t.slice(0,i).matchAll(/\[Page\s+(\d+)\]/g)];
  let page=m.length?m[m.length-1][1]:null;
  let s=t.slice(Math.max(0,i-65),Math.min(t.length,i+q.length+120)).replace(/\s+/g,' ');
  return (page?'Page '+page+' · ':'')+'…'+s+'…';
}

async function loadProjects(){
  projects=await allProjects();
  const filter=$('projectFilter'),old=filter.value;
  filter.replaceChildren();
  const mk=(v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;filter.append(o);};
  mk('all','All projects and files');
  mk('none','Unassigned files');
  for(const p of projects)mk(String(p.id),p.name);
  if([...filter.options].some(o=>o.value===old))filter.value=old;
}

async function createNewProject(){
  const name=$('projectName').value.trim();
  if(!name){$('projectStatus').textContent='Enter a project name first.';return;}
  if(projects.some(p=>p.name.toLowerCase()===name.toLowerCase())){
    $('projectStatus').textContent='This project already exists.';return;
  }
  try{
    await addProject({name,created:Date.now()});
    $('projectName').value='';
    await loadProjects();
    $('projectFilter').value='all';
    $('projectStatus').textContent='Project created: '+name;
    await render();
  }catch(e){$('projectStatus').textContent='Could not create project: '+e.message;}
}

async function assignProjects(f,values){
  f.projectIds=values.map(Number);
  f.projectId=f.projectIds.length?f.projectIds[0]:null;
  try{
    await put(f);
    $('status').textContent='Research associations updated.';
    await render();
  }catch(e){$('status').textContent='Could not update associations: '+e.message;}
}

async function render(){
  let files=await allFiles();
  let q=norm($('search').value.trim()),ql=q.toLocaleLowerCase();
  let selected=$('projectFilter').value;

  $('totalCount').textContent=files.length;
  $('totalSize').textContent=fmt(files.reduce((a,f)=>a+f.size,0));
  $('indexedCount').textContent=files.filter(f=>!!f.extractedText).length;

  let shown=files.filter(f=>{
    let ids=fileProjects(f).map(Number);
    let pm=selected==='all'||(selected==='none'&&ids.length===0)||ids.includes(Number(selected));
    let tm=!q||norm(f.name).toLocaleLowerCase().includes(ql)||(f.type||'').toLocaleLowerCase().includes(ql)||norm(f.extractedText).toLocaleLowerCase().includes(ql);
    return pm&&tm&&(activeFilter==='all'||cat(f)===activeFilter);
  });

  let host=$('files');
  host.replaceChildren();
  if(!shown.length){
    let e=document.createElement('div');
    e.className='empty';
    e.textContent=files.length?'No matching files in this selection.':'Your library is empty.';
    host.append(e);
    return;
  }

  for(let f of shown){
    let row=document.createElement('div');row.className='file';
    let i=document.createElement('div');i.className='fileicon';i.textContent=ico(cat(f));
    let info=document.createElement('div');info.className='fileinfo';
    let nm=document.createElement('div');nm.className='filename';nm.textContent=f.name;
    let m=document.createElement('div');m.className='meta';
    m.textContent=`${fmt(f.size)} · ${f.type||'Unknown type'} · ${new Date(f.added).toLocaleDateString()}${f.extractedText?' · Text indexed':''}`;
    let pl=document.createElement('div');pl.className='meta';
    pl.textContent='Research associations: '+projectNames(f);
    info.append(nm,m,pl);

    if(q&&f.extractedText){
      let s=excerpt(f.extractedText,q);
      if(s){let sn=document.createElement('div');sn.className='snippet';sn.textContent=s;info.append(sn);}
    }

    let b=document.createElement('div');b.className='filebuttons';
    let open=document.createElement('button');
    open.className='secondary small';open.textContent='Open';open.onclick=()=>preview(f);
    b.append(open);
    let canIndex=f.type==='application/pdf'||/\.pdf$/i.test(f.name)||(f.type||'').startsWith('text/')||/\.(txt|md|csv|json|html|xml)$/i.test(f.name)||cat(f)==='image';
    if(canIndex){
      let ix=document.createElement('button');
      ix.className='secondary small';
      ix.textContent=f.extractedText?'Re-index':'Smart index';
      ix.onclick=()=>indexText(f,ix);
      b.append(ix);
    }

    let assoc=document.createElement('details');
    let summary=document.createElement('summary');
    summary.textContent='Manage research associations';
    summary.style.cssText='cursor:pointer;color:var(--accent);margin-top:8px';
    assoc.append(summary);
    let checks=document.createElement('div');checks.style.padding='8px';
    for(const p of projects){
      let label=document.createElement('label');
      label.style.cssText='display:flex;align-items:center;gap:8px;margin:7px 0';
      let c=document.createElement('input');
      c.type='checkbox';c.value=String(p.id);
      c.checked=fileProjects(f).some(id=>Number(id)===Number(p.id));
      c.style.width='auto';
      label.append(c,document.createTextNode(p.name));
      checks.append(label);
    }
    let save=document.createElement('button');
    save.className='secondary small';save.textContent='Save associations';
    save.onclick=()=>assignProjects(f,[...checks.querySelectorAll('input:checked')].map(x=>x.value));
    assoc.append(checks,save);
    info.append(assoc);

    let del=document.createElement('button');
    del.className='danger small';del.textContent='Delete';
    del.onclick=async()=>{
      if(confirm(`Remove ${f.name} from Smriti? The original phone file will not be deleted.`)){
        await remove(f.id);await render();
      }
    };
    b.append(del);
    row.append(i,info,b);
    host.append(row);
  }
}

async function pdfLib(){
  if(pdfjsPromise)return pdfjsPromise;
  pdfjsPromise=new Promise((resolve,reject)=>{
    if(window.pdfjsLib){resolve(window.pdfjsLib);return;}
    let s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload=()=>{
      if(!window.pdfjsLib){reject(Error('PDF.js did not load'));return;}
      window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    s.onerror=()=>{pdfjsPromise=null;reject(Error('Could not load PDF.js. Connect to the internet and retry.'));};
    document.head.append(s);
  });
  return pdfjsPromise;
}
/* ===== Hindi repair: PDFs that store ि in visual order ===== */
const DV_CONS='[\\u0915-\\u0939\\u0958-\\u095F]';
const DV_CLUSTER=DV_CONS+'\\u093C?(?:\\u094D'+DV_CONS+'\\u093C?)*';
const RE_I_MOVE=new RegExp('\\u093F('+DV_CLUSTER+')','g');
const RE_I_GOOD=new RegExp('(?:'+DV_CONS+'|\\u093C)\\u093F','g');
function fixDevanagari(t){
  t=norm(t);
  t=t.replace(/[ \t]+([\u093E\u0940-\u094D\u0900-\u0903\u093C])/g,'$1').replace(/\u094D[ \t]+/g,'\u094D');
  let all=(t.match(/\u093F/g)||[]).length;
  if(!all)return t;
  let good=(t.match(RE_I_GOOD)||[]).length;
  let bad=all-good;
  if(bad>=3&&bad/all>=0.15)t=t.replace(RE_I_MOVE,'$1\u093F');
  return t;
}
function oddChars(t){
  let m={};
  for(const ch of t){
    const c=ch.codePointAt(0);
    if(c<0x250||(c>=0x900&&c<=0x97F)||(c>=0xA80&&c<=0xAFF)||(c>=0x2000&&c<=0x206F))continue;
    m[c]=(m[c]||0)+1;
  }
  return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6)
    .map(([c,n])=>'U+'+Number(c).toString(16).toUpperCase().padStart(4,'0')+'×'+n).join(' ');
}
async function extractPdf(blob){
  let lib=await pdfLib();
  let pdf=await lib.getDocument({data:await blob.arrayBuffer()}).promise;
  let parts=[],count=0,processed=0,limit=Math.min(pdf.numPages,100);
  for(let p=1;p<=limit;p++){
    let page=await pdf.getPage(p);
    let c=await page.getTextContent();
        let line=fixDevanagari(c.items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('')).trim();
    if(line){parts.push(`\n[Page ${p}]\n${line}`);count+=line.length;}
    processed=p;
    if(count>=1500000)break;
  }
  return {text:parts.join('\n').slice(0,1500000),pages:pdf.numPages,processed};
}

/* ===== OCR (Tesseract.js, hin+guj+eng) ===== */
let tessPromise,ocrWorker,ocrCancel=false;
const OCR_LANGS=['hin','guj','eng'];
const OCR_LANGPATH='https://tessdata.projectnaptha.com/4.0.0_fast';
const OCR_MAX_PAGES=100;

function loadTesseract(){
  if(tessPromise)return tessPromise;
  tessPromise=new Promise((resolve,reject)=>{
    if(window.Tesseract){resolve(window.Tesseract);return;}
    let s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('OCR engine did not load'));
    s.onerror=()=>{tessPromise=null;reject(Error('Could not load OCR engine. Connect to the internet and retry.'));};
    document.head.append(s);
  });
  return tessPromise;
}
async function getOcrWorker(){
  if(ocrWorker)return ocrWorker;
  let T=await loadTesseract();
  $('status').textContent='Preparing OCR. First time downloads about 10 MB…';
  ocrWorker=await T.createWorker(OCR_LANGS,1,{
    langPath:OCR_LANGPATH,
    logger:m=>{if(m.status&&m.status.includes('loading'))$('status').textContent='OCR setup: '+m.status+' '+Math.round((m.progress||0)*100)+'%';}
  });
  return ocrWorker;
}
function needsOcr(text,pages){
  const t=(text||'').replace(/\[Page \d+\]/g,'').replace(/\s/g,'');
  if(t.length<20||t.length/Math.max(1,pages)<50)return true;
  const bad=(t.match(/[\uFFFD\u25CC\uE000-\uF8FF]/g)||[]).length;
  return bad/t.length>0.03;
}
async function ocrPdf(blob,f){
  let lib=await pdfLib();
  let pdf=await lib.getDocument({data:await blob.arrayBuffer()}).promise;
  let w=await getOcrWorker();
  let parts=[],total=Math.min(pdf.numPages,OCR_MAX_PAGES),done=0;
  for(let p=1;p<=total;p++){
    if(ocrCancel)break;
    let page=await pdf.getPage(p);
    let vp=page.getViewport({scale:2});
    let cv=document.createElement('canvas');
    cv.width=vp.width;cv.height=vp.height;
    await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    let r=await w.recognize(cv);
    cv.width=cv.height=0;page.cleanup();
    let line=norm(r.data.text).trim();
    if(line)parts.push(`\n[Page ${p}]\n${line}`);
    done=p;
    $('status').textContent=`OCR page ${p} of ${total}. Tap Stop OCR to stop and keep progress.`;
    if(p%10===0){f.extractedText=parts.join('\n');f.indexMethod='ocr';await put(f);}
  }
  return {text:parts.join('\n').slice(0,1500000),pages:pdf.numPages,processed:done};
}
async function ocrImage(blob){
  let w=await getOcrWorker();
  let r=await w.recognize(blob);
  return norm(r.data.text).trim();
}

async function indexText(f,btn){
  let old=btn.textContent;
  btn.disabled=true;btn.textContent='Indexing…';
  ocrCancel=false;
  const isPdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);
  const isImg=(f.type||'').startsWith('image/')||/\.(jpg|jpeg|png|webp)$/i.test(f.name);
  const isTxt=(f.type||'').startsWith('text/')||/\.(txt|md|csv|json|html|xml)$/i.test(f.name);
  $('status').textContent='Extracting '+f.name+' locally. Keep this page open.';
  try{
    let text='',method='text';
    if(isPdf){
      let r=await extractPdf(f.blob);
      text=r.text;
      if(needsOcr(text,r.processed)){
        $('status').textContent='No usable text found. Switching to OCR…';
        btn.disabled=false;btn.textContent='Stop OCR';
        btn.onclick=()=>{ocrCancel=true;btn.disabled=true;btn.textContent='Stopping…';};
        let o=await ocrPdf(f.blob,f);
        text=o.text;method='ocr';
        $('status').textContent=`OCR done for ${o.processed} of ${o.pages} pages.`;
      }else $('status').textContent=`Processed ${r.processed} of ${r.pages} PDF pages.`;
    }else if(isImg){
      $('status').textContent='Running OCR on image…';
      text=await ocrImage(f.blob);method='ocr';
    }else if(isTxt){
      if(f.size>1000000)throw Error('Text file exceeds the 1 MB limit.');
      text=norm(await f.blob.text()).slice(0,1500000);
    }else throw Error('Unsupported file type for indexing.');
    if(!text.trim())throw Error('No text found, even with OCR.');
    f.extractedText=text;f.indexedAt=Date.now();f.indexMethod=method;
    await put(f);
    $('status').textContent=(method==='ocr'?'OCR text':'Text')+' indexed locally. Search words from inside this document.';
  }catch(e){
    $('status').textContent='Indexing failed: '+e.message;
  }finally{
    btn.disabled=false;btn.textContent=old;await render();
  }
}

async function preview(f){
  $('previewTitle').textContent=f.name;
  let body=$('previewBody');body.replaceChildren();
  let url=URL.createObjectURL(f.blob);
  if((f.type||'').startsWith('image/')){
    let im=document.createElement('img');
    im.src=url;im.style.cssText='max-width:100%;max-height:60vh';body.append(im);
  }else if(f.type==='application/pdf'||f.name.toLowerCase().endsWith('.pdf')){
    let a=document.createElement('a');
    a.href=url;a.target='_blank';a.rel='noopener';a.textContent='Open PDF in browser';body.append(a);
  }else if((f.type||'').startsWith('text/')){
    let p=document.createElement('pre');p.textContent=await f.blob.text();body.append(p);
  }else{
    let p=document.createElement('p');p.textContent='Preview is not available for this file type.';body.append(p);
  }
  if(f.extractedText){
    let h=document.createElement('h3');h.textContent='Extracted text preview';
    let p=document.createElement('pre');p.textContent=f.extractedText.slice(0,4000);
    body.append(h,p);
  }
  $('preview').showModal();
}

$('picker').onchange=async e=>{
  let n=0;
  for(let f of [...e.target.files]){
    try{
      await add({name:f.name,type:f.type||'',size:f.size,added:Date.now(),modified:f.lastModified,blob:f,projectId:null});
      n++;
    }catch(err){$('status').textContent='Could not store '+f.name+'. Storage may be full.';}
  }
  e.target.value='';
  $('status').textContent=`Imported ${n} file(s) locally.`;
  await render();
};

$('search').oninput=render;
$('projectFilter').onchange=render;
$('createProject').onclick=createNewProject;
$('projectName').addEventListener('keydown',e=>{if(e.key==='Enter')createNewProject();});
document.querySelectorAll('.filter').forEach(b=>{b.onclick=()=>{activeFilter=b.dataset.filter;render();};});
$('refresh').onclick=render;

(async()=>{
  try{
    db=await openDB();
    await loadProjects();
    await render();
    $('status').textContent='Local library ready. Existing imported files are preserved.';
  }catch(e){$('status').textContent='Could not open local library database: '+e.message;}
})();

if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
