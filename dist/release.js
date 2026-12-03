'use strict';
const suffix=(n,ext)=>n+'.'+ext;
function safeName(n){
  return String(n||'Проект').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(0,100)||'Документ'
}
function download(name,bytes,type='application/octet-stream'){
  const blob=bytes instanceof Blob?bytes:new Blob([bytes],{type});
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;
  a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),60000)
}
async function releaseFiles(p,types,formats,drawings){
  p=structuredClone(p);
  let m=projectModel(p);
  if(p.settings.strict&&m.errors)throw Error('Строгий выпуск заблокирован: '+m.errors+' критических ошибок.');
  if(!types.length&&!drawings)throw Error('Выберите хотя бы один документ.');
  if(types.length&&!formats.length)throw Error('Выберите формат файла.');
  let files=[],skipped=[],lists=[];
  const prefix=p.settings.strict?'':'Черновик_';
  const name=n=>prefix+(p.settings.naming==='project'?safeName(p.name)+'_':p.settings.naming==='designation'?safeName(p.settings.designation||p.designation||p.name)+'_':'')+n;
  const push=(path,data,type)=>{
    files.push({path,blob:new Blob([data],{type})})
  };
  for(const t of types){
    const sheet=docRows(p,t,m);
    const dir=t==='bom'?'01_Спецификация':t==='register'?'02_Чертежи':t==='check'?'04_Контроль':'03_Перечни';
    const base=dir+'/'+name(sheet.title.replaceAll(' ','_'));
    if(formats.includes('pdf'))push(base+'.pdf',await TemplateEngine.pdf(sheet),'application/pdf');
    if(formats.includes('xlsx')){
      if(dir==='03_Перечни')lists.push(sheet);else push(base+'.xlsx',await TemplateEngine.xlsx([sheet]),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    }
  }
  if(lists.length)push('03_Перечни/'+name('Перечни')+'.xlsx',await TemplateEngine.xlsx(lists),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  if(drawings){
    for(const f of p.files.filter(f=>f.kind==='pdf'&&f.include!==false)){
      if(!f.blob||f.failed){
        skipped.push(f.path);
        continue
      }
      let folder=p.definitions.find(d=>d.id===f.link)?.Category==='Сборочные единицы'?'':'Чертежи_деталей/';
      let path='02_Чертежи/'+folder+safeName(f.path.split('/').pop());
      if(files.some(x=>x.path.toLowerCase()===path.toLowerCase())){
        skipped.push(f.path);
        continue
      }
      files.push({path,blob:f.blob})
    }
    for(const r of registry(p).filter(x=>x.status==='Отсутствует'))skipped.push(r.d.Designation||r.d.id)
  }
  if(!files.length)throw Error('Нет выбранных документов, доступных для формирования.');
  const now=new Date().toISOString(),status=!p.settings.strict?'Черновик':skipped.length||m.issues.some(i=>i.cause==='Отсутствует PDF-чертёж')?'Неполный комплект':'Выбранные документы сформированы';
  const manifest={
    schemaVersion:1,
    project:p.name,
    modelVersion:p.version,
    source:p.source,
    configuration:p.configuration,
    time:now,
    settings:p.settings,
    selected:{types,formats,drawings},
    issues:m.issues,
    status,
    skipped,
    documents:files.map(f=>({path:f.path,size:f.blob.size,status:'Сформирован'}))
  };
  push('04_Контроль/project.json',JSON.stringify(publicProject(p),null,2),'application/json');
  push('04_Контроль/manifest.json',JSON.stringify(manifest,null,2),'application/json');
  const z=new JSZip;
  for(const f of files)z.file(safeName(p.name)+'/'+f.path,new Uint8Array(await f.blob.arrayBuffer()));
  return {
    version:p.version,
    time:now,
    status,
    files,
    archive:new Blob([await z.generateAsync({type:'uint8array',compression:'DEFLATE'})],{type:'application/zip'})
  }
}
