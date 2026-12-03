'use strict';
const MAX_PORTABLE=160*1024*1024;
const MAX_FILE=32*1024*1024,MAX_TOTAL=96*1024*1024,MAX_FILES=2000;
const ext=path=>path.split('.').pop().toLowerCase();
function safePath(s){
  if(typeof s!=='string'||!s||s.length>600||s.startsWith('/')||s.includes('\\')||s.split('/').some(x=>['..','.',''].includes(x))||/[:\x00-\x1f]/.test(s))throw Error('Недопустимый путь файла.');
  return s
}
function zipGuard(bytes){
  const b=new Uint8Array(bytes),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  let end=-1;
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===b.length){
    end=i;
    break
  }
  if(end<0||v.getUint16(end+4,true)!==0||v.getUint16(end+6,true)!==0)throw Error('Некорректный или многотомный ZIP.');
  const n=v.getUint16(end+10,true);
  let i=v.getUint32(end+16,true),sum=0;
  const paths=new Set;
  if(n>MAX_FILES)throw Error('Архив содержит слишком много файлов.');
  for(let j=0;j<n;j++){
    if(i+46>end||v.getUint32(i,true)!==0x02014b50)throw Error('Повреждён каталог ZIP.');
    let size=v.getUint32(i+24,true),nl=v.getUint16(i+28,true);
    sum+=size;
    if(size>MAX_FILE||sum>MAX_TOTAL||v.getUint16(i+8,true)&1)throw Error('Архив зашифрован или превышает лимит распаковки.');
    let name=new TextDecoder().decode(b.subarray(i+46,i+46+nl));
    safePath(name.replace(/\/$/,''));
    if(paths.has(name))throw Error('В ZIP повторяется путь файла.');
    paths.add(name);
    i+=46+nl+v.getUint16(i+30,true)+v.getUint16(i+32,true)
  }
  return {count:n,size:sum}
}
async function unpack(files){
  const out=[],log=[];
  let total=0;
  const paths=new Set();
  let accepted=['sldasm','sldprt','slddrw','xlsx','csv','json','pdf'];
  function add(path,blob){
    safePath(path);
    if(paths.has(path))throw Error('Путь повторяется: '+path);
    paths.add(path);
    if(!accepted.includes(ext(path))){
      log.push('Пропущен неподдерживаемый файл '+path);
      return
    }
    total+=blob.size;
    if(total>MAX_TOTAL||out.length>=MAX_FILES||blob.size>MAX_FILE)throw Error('Превышен лимит загружаемых данных.');
    out.push({path,blob,kind:ext(path),include:true})
  }
  for(const f of files){
    if(f.size>MAX_FILE&&ext(f.name)==='json'&&files.length===1&&f.size<=MAX_PORTABLE){
      const raw=JSON.parse(await f.text());
      if(raw.schemaVersion!==1||!Array.isArray(raw.attachments)||!Array.isArray(raw.definitions)||!Array.isArray(raw.occurrences))throw Error('Большой JSON должен быть переносимой копией проекта.');
      return {files:[{path:safePath(f.name),kind:'json',blob:f,include:true,portableRaw:raw}],log:[]}
    }
    if(f.size>MAX_FILE)throw Error('Файл больше 32 МиБ: '+f.name);
    if(ext(f.name)!=='zip'){
      add(f.webkitRelativePath||f.name,f);
      continue
    }
    const bytes=await f.arrayBuffer();
    const g=zipGuard(bytes);
    if(g.size+total>MAX_TOTAL)throw Error('Превышен общий лимит распаковки 96 МиБ.');
    const z=await JSZip.loadAsync(bytes);
    for(const ent of Object.values(z.files)){
      if(ent.dir)continue;
      safePath(ent.unsafeOriginalName||ent.name);
      if(!accepted.includes(ext(ent.name))){
        log.push('Пропущен '+ent.name);
        continue
      }
      const data=await boundedEntry(ent,Math.min(MAX_FILE,MAX_TOTAL-total));
      add(ent.name,new Blob([data]))
    }
  }
  for(const f of out){
    if(f.kind==='pdf'&&!(await f.blob.slice(0,5).text()).startsWith('%PDF-'))throw Error('Некорректный заголовок PDF: '+f.path);
    if(f.kind==='xlsx')zipGuard(await f.blob.arrayBuffer())
  }
  return {files:out,log}
}
function boundedEntry(entry,max){
  return new Promise((res,rej)=>{
    const chunks=[];
    let len=0,aborted=false;
    const stream=entry.internalStream('uint8array');
    stream.on('data',c=>{
      if(aborted)return;
      len+=c.length;
      if(len>max){
        aborted=true;
        stream.pause();
        rej(Error('Данные превышают лимит распаковки.'));
        return
      }
      chunks.push(c)
    }).on('error',rej).on('end',()=>{
      if(aborted)return;
      const out=new Uint8Array(len);
      let i=0;
      for(const c of chunks){
        out.set(c,i);
        i+=c.length
      }
      res(out)
    });
    stream.resume()
  })
}
function csv(text){
  const source=text.replace(/^\ufeff/,'');
  let first=source.split(/\r?\n/)[0],del=[';',',','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
  let result=[],row=[],val='',quote=false;
  for(let i=0;i<source.length;i++){
    let c=source[i];
    if(c==='"'){
      if(quote&&source[i+1]==='"'){
        val+='"';
        i++
      }else quote=!quote
    }else if(!quote&&c===del){
      row.push(val);
      val=''
    }else if(!quote&&/[\r\n]/.test(c)){
      if(c==='\r'&&source[i+1]==='\n')i++;
      row.push(val);
      if(row.some(x=>x.trim()))result.push(row);
      row=[];
      val=''
    }else val+=c
  }
  if(quote)throw Error('Незакрытая кавычка в CSV.');
  row.push(val);
  if(row.some(x=>x.trim()))result.push(row);
  return result
}
function guess(header){
  const norm=x=>String(x).trim().toLowerCase().replace(/[.\s_-]+/g,'');
  const h=norm(header);
  for(const [k,l] of Object.entries(labels))if(norm(k)===h||norm(l)===h)return k;
  return ({
    колво:'Quantity',
    кол:'Quantity',
    qty:'Quantity',
    название:'Name',
    деталь:'Name',
    масса:'Mass',
    обозн:'Designation',
    едизм:'Unit',
    раздел:'Category',
    источник:'Source',
    номер:'Designation',
    partname:'Name',
    partno:'PartNumber',
    ид:'id'
  })[h]||''
}
function tableModel(rows,map,source){
  if(rows.length>50000)throw Error('В таблице больше 50 000 строк.');
  if(!map.includes('Name')&&!map.includes('Designation'))throw Error('Сопоставьте наименование или обозначение.');
  const assigned=map.filter(Boolean);
  if(new Set(assigned).size!==assigned.length)throw Error('Одно поле сопоставлено нескольким столбцам.');
  const defs=new Map,occ=[],identities=new Map;
  let sectionCategory='';
  for(const cells of rows){
    if(!cells.some(x=>x!==''&&x!=null))continue;
    const r={};
    map.forEach((k,i)=>{
      if(k&&cells[i]!=null&&cells[i]!=='')r[k]=cells[i]
    });
    const values=Object.values(r);
    if(values.length===1&&categories.includes(String(values[0]))){
      sectionCategory=String(values[0]);
      continue
    }
    if(!r.Category&&sectionCategory)r.Category=sectionCategory;
    let identity=r.definitionId?JSON.stringify([r.definitionId,r.Configuration||'']):r.FilePath?JSON.stringify([r.FilePath,r.Configuration||'']):'';
    let did=identity?identities.get(identity):null;
    if(!did){
      did=r.definitionId&&!defs.has(String(r.definitionId))?String(r.definitionId):uid();
      if(identity)identities.set(identity,did);
      const d=enrich({...r,id:did},source);
      delete d.Suppressed;
      delete d.ExcludedFromBOM;
      defs.set(did,d)
    }
    else {
      let d=defs.get(did);
      for(const k of ['Name','Designation','Category','Material','Mass','Unit','Manufacturer','PartNumber','Revision','Standard'])if(r[k]!=null&&d[k]!=null&&String(r[k])!==String(d[k]))throw Error('Противоречивые свойства у модели '+(r.FilePath||r.definitionId)+': '+labels[k]);
    }
    occ.push({
      id:String(r.id||uid()),
      definitionId:did,
      parentId:r.ParentID?String(r.ParentID):null,
      Quantity:r.Quantity??null,
      Suppressed:isOn(r.Suppressed),
      ExcludedFromBOM:isOn(r.ExcludedFromBOM),
      source
    })
  }
  if(!occ.length)throw Error('В таблице нет строк с данными.');
  return parseModel({definitions:[...defs.values()],occurrences:occ},source)
}
function publicProject(p){
  const {files,...rest}=p;
  return {...rest,files:files.map(({blob,...f})=>f)}
}
function from64(s){
  if(typeof s!=='string'||s.length>MAX_FILE*1.37)throw Error('Некорректное вложение JSON.');
  return Uint8Array.from(atob(s),c=>c.charCodeAt(0))
}
async function portable(p){
  const snap=publicProject(p);
  snap.attachments=[];
  for(const f of p.files){
    if(!f.blob)continue;
    const s=await new Promise((res,rej)=>{
      const r=new FileReader();
      r.onerror=()=>rej(r.error);
      r.onload=()=>res(String(r.result).split(',')[1]);
      r.readAsDataURL(f.blob)
    });
    snap.attachments.push({path:f.path,data:s})
  }
  return snap
}
async function restoreAttachments(raw){
  const out=[];
  let total=0;
  if(!Array.isArray(raw.attachments??[]))throw Error('Ожидается массив вложений.');
  for(const a of raw.attachments||[]){
    let bytes=from64(a.data);
    total+=bytes.length;
    if(total>MAX_TOTAL||out.length>=MAX_FILES)throw Error('Превышен лимит вложений.');
    const path=safePath(a.path),kind=ext(path),meta=(raw.files||[]).find(f=>f.path===path)||{};
    if(kind==='pdf'&&new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Некорректное вложение PDF.');
    out.push({
      path,
      kind,
      link:String(meta.link||''),
      include:meta.include!==false,
      sheets:meta.sheets,
      format:meta.format,
      blob:new Blob([bytes],{type:kind==='pdf'?'application/pdf':'application/octet-stream'})
    })
  }
  return out
}
function normalizeSettings(raw={}){
  let s=structuredClone(defaults);
  for(const k of Object.keys(s)){
    if(typeof s[k]==='string'&&typeof raw[k]==='string')s[k]=raw[k].slice(0,500);
    if(typeof s[k]==='boolean'&&typeof raw[k]==='boolean')s[k]=raw[k]
  }
  if(Array.isArray(raw.columns)){
    const c=raw.columns.filter(x=>typeof x==='string'&&Object.hasOwn(labels,x));
    if(c.length)s.columns=[...new Set(c)]
  }
  if(Array.isArray(raw.formats))s.formats=raw.formats.filter(x=>['pdf','xlsx'].includes(x));
  s.numberStart=Math.max(1,Math.floor(number(raw.numberStart)||1));
  return s
}
const dbPromise=()=>new Promise((res,rej)=>{
  const r=indexedDB.open('specauto.workspace',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'});
  r.onsuccess=()=>res(r.result);
  r.onerror=()=>rej(r.error)
});
async function transact(mode,fn){
  const db=await dbPromise();
  return new Promise((res,rej)=>{
    const tx=db.transaction('projects',mode);
    let result,err;
    tx.oncomplete=()=>{
      db.close();
      res(result)
    };
    tx.onabort=tx.onerror=()=>{
      db.close();
      rej(err||tx.error||Error('Не удалось сохранить проект.'))
    };
    fn(tx.objectStore('projects'),v=>result=v,e=>{
      err=e;
      tx.abort()
    })
  })
}
const ProjectManager={
  list:()=>transact('readonly',(s,set)=>{
    let r=s.getAll();
    r.onsuccess=()=>set(r.result)
  }),
  save:(p,expected)=>transact('readwrite',(s,set,fail)=>{
    let r=s.get(p.id);
    r.onsuccess=()=>{
      if(expected!==undefined&&r.result?.version!==expected){
        fail(Error('Проект уже изменён в другой вкладке. Откройте актуальную версию.'));
        return
      }
      s.put(p)
    }
  }),
  remove:id=>transact('readwrite',s=>s.delete(id))
};
const CadAdapter={async analyze(url,files,root,configuration){
  let u=new URL(url);
  if(!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Укажите HTTP(S)-адрес локального Windows-агента.');
  const body=new FormData;
  body.append('root',root);
  body.append('configuration',configuration||'');
  for(const f of files.filter(f=>['sldasm','sldprt','slddrw'].includes(f.kind))){
    body.append('paths',f.path);
    body.append('files',f.blob,f.path.split('/').pop())
  }
  const r=await fetch(u,{method:'POST',body,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(90000)});
  if(!r.ok)throw Error('Обработчик вернул HTTP '+r.status);
  const raw=await r.json();
  const model=parseModel(raw,'CAD');
  return {...model,attachments:await restoreAttachments(raw)}
}};
globalThis.IO={
  unpack,
  zipGuard,
  csv,
  guess,
  tableModel,
  publicProject,
  portable,
  restoreAttachments,
  normalizeSettings,
  ProjectManager,
  CadAdapter,
  safePath
};
