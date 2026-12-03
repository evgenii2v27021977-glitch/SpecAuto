'use strict';
const categories=['Документация','Комплексы','Сборочные единицы','Детали','Стандартные изделия','Прочие изделия','Материалы','Комплекты'];
const labels={
  id:'ID',
  ParentID:'ParentID',
  definitionId:'ID модели',
  FilePath:'Путь файла',
  Configuration:'Конфигурация',
  Designation:'Обозначение',
  Name:'Наименование',
  Category:'Категория',
  Quantity:'Количество',
  Material:'Материал',
  Mass:'Масса, кг',
  Unit:'Единица',
  Standard:'Стандарт',
  Manufacturer:'Производитель',
  PartNumber:'Артикул',
  Drawing:'Чертёж',
  Revision:'Ревизия',
  Note:'Примечание',
  Suppressed:'Подавлен',
  ExcludedFromBOM:'Исключён из BOM',
  Format:'Формат',
  Zone:'Зона',
  Position:'Позиция',
  ReportedTotal:'Итог источника',
  BOMRule:'Правило BOM',
  Source:'Источник данных'
};
const defaults={
  company:'',
  developer:'',
  reviewer:'',
  designation:'',
  revision:'',
  date:'',
  paper:'A4',
  orientation:'landscape',
  columns:['Format','Zone','Position','Designation','Name','Quantity','Note'],
  sort:'original',
  numberStart:1,
  group:true,
  template:'eskd',
  strict:true,
  naming:'document',
  formats:['pdf','xlsx']
};
function uid(){
  return crypto.randomUUID()
}
function fresh(name='Новый проект'){
  return {
    schemaVersion:1,
    id:uid(),
    name,
    source:'user',
    version:1,
    modified:new Date().toISOString(),
    configuration:'',
    definitions:[],
    occurrences:[],
    files:[],
    log:[],
    settings:structuredClone(defaults),
    rootId:'',
    cadRoot:'',
    release:null
  }
}
function isOn(v){
  return v===true||v===1||['true','1','да'].includes(String(v).toLowerCase())
}
function number(v){
  return v==null||String(v).trim()===''?NaN:Number(String(v).replace(',','.'))
}
function isQty(v){
  return Number.isFinite(number(v))&&number(v)>0
}
function propSource(d,k){
  return d.sources?.[k]||d.source||'Неизвестно'
}
function enrich(raw,source){
  const d={id:String(raw.id??raw.ID??uid()),source,sources:{}};
  for(const k of Object.keys(labels).concat(['RequiredDrawing','DrawingRequired','RequiredConfiguration','QuantityOverride','OccurrenceConfiguration'])){
    if(['id','ParentID','definitionId'].includes(k))continue;
    if(raw[k]!=null&&typeof raw[k]!=='object'){
      d[k]=raw[k];
      d.sources[k]=String(raw.sources?.[k]||raw.source||source)
    }
  }
  return d
}
function parseModel(raw,source='JSON'){
  if(!raw||!Array.isArray(raw.definitions)||!Array.isArray(raw.occurrences))throw Error('JSON должен содержать массивы definitions и occurrences.');
  if(raw.schemaVersion!=null&&raw.schemaVersion!==1)throw Error('Версия JSON-контракта не поддерживается.');
  if(raw.definitions.length+raw.occurrences.length>50000)throw Error('Слишком много строк модели.');
  const defs=raw.definitions.map(d=>{
    if(!d||!(d.id??d.ID))throw Error('Нет ID определения компонента.');
    return enrich(d,source)
  });
  const occ=raw.occurrences.map(o=>{
    if(!o||!(o.id??o.ID)||!(o.definitionId??o.DefinitionID))throw Error('Вхождению нужны id и definitionId.');
    return {
      id:String(o.id??o.ID),
      definitionId:String(o.definitionId??o.DefinitionID),
      parentId:String(o.parentId??o.ParentID??'')||null,
      Quantity:o.Quantity??null,
      Suppressed:isOn(o.Suppressed),
      ExcludedFromBOM:isOn(o.ExcludedFromBOM),
      rootConfiguration:String(o.rootConfiguration||''),
      source:o.source||source
    }
  });
  for(const a of [defs,occ])if(new Set(a.map(x=>x.id)).size!==a.length)throw Error('Идентификаторы в пределах одного массива должны быть уникальны.');
  return {
    definitions:defs,
    occurrences:occ,
    configuration:String(raw.configuration||''),
    configurations:Array.isArray(raw.configurations)?raw.configurations.map(String):[]
  }
}
function drawingRequired(d){
  const flag=d.RequiredDrawing??d.DrawingRequired;
  return flag!=null?isOn(flag):Boolean(d.Drawing||d.Category==='Детали')
}
function calculateBOM(p){
  const defs=new Map(p.definitions.map(d=>[d.id,d])), os=new Map(p.occurrences.map(o=>[o.id,o])), byParent=new Map, issues=[],forest=[], totals=new Map,seen=new Set,active=new Set;
  const issue=(severity,component,cause,action)=>issues.push({severity,component,cause,action});
  for(const o of p.occurrences){
    if(!byParent.has(o.parentId))byParent.set(o.parentId,[]);
    byParent.get(o.parentId).push(o)
  }
  let roots=byParent.get(null)||[];
  if(p.rootId)roots=os.has(p.rootId)?[os.get(p.rootId)]:[];
  const scan=(items,depth,factor,blocked=false,display=true,inside=true)=>{
    for(const o of items){
      if(active.has(o.id)){
        issue('error',o.definitionId,'Циклическая ссылка в дереве','Исправьте ParentID в источнике.');
        continue
      }
      if(seen.has(o.id))continue;
      seen.add(o.id);
      active.add(o.id);
      if(depth>160){
        issue('error',o.definitionId,'Превышена глубина дерева','Проверьте вложенность подсборок.');
        active.delete(o.id);
        continue
      }
      const d=defs.get(o.definitionId);
      const inConfig=inside&&(!o.rootConfiguration||!p.configuration||o.rootConfiguration===p.configuration);
      let skip=blocked||!inConfig||isOn(o.Suppressed)||isOn(o.ExcludedFromBOM)||isOn(d?.Suppressed)||isOn(d?.ExcludedFromBOM);
      let total=isQty(o.Quantity)&&Number.isFinite(factor)?number(o.Quantity)*factor:NaN;
      if(!d)issue('error',o.definitionId,'Ссылка на отсутствующий компонент','Восстановите определение '+o.definitionId+' в JSON.');
      if(!isQty(o.Quantity)||!Number.isFinite(total)&&Number.isFinite(factor))issue('error',o.definitionId,'Некорректное количество во вхождении '+o.id,'Укажите положительное конечное число.');
      if(display&&inConfig)forest.push({o,d,depth,total,skip});
      const rule=String(d?.BOMRule||'').toLowerCase();
      if(d&&display&&inConfig&&!skip&&rule!=='promote')totals.set(d.id,(totals.has(d.id)?totals.get(d.id):0)+total);
      scan(byParent.get(o.id)||[],depth+1,total,skip||rule==='hide',display,inConfig);
      active.delete(o.id)
    }
  };
  scan(roots,0,1);
  if(!p.rootId){
    for(const o of p.occurrences)if(!seen.has(o.id)){
      if(o.parentId&&!os.has(o.parentId))issue('error',o.definitionId,'Не найдена родительская подсборка '+o.parentId,'Восстановите ParentID в источнике.');
      scan([o],0,1,true,false)
    }
  }
  const rows=Array.from(totals,([id,calculated])=>({d:defs.get(id),calculated,qty:defs.get(id).QuantityOverride??calculated}));
  return {rows,forest,issues};
}
function validateProject(p,calculation){
  const {rows,forest}=calculation;
  const issues=calculation.issues.slice();
  const issue=(severity,component,cause,action)=>issues.push({severity,component,cause,action});
  const linkedPdf=new Set(p.files.filter(f=>f.kind==='pdf'&&!f.failed).map(f=>f.link));
  const ds=new Map,outputs=new Map;
  const filePaths=new Set(p.files.map(f=>f.path));
  if(!rows.length)issue('error','','Пустая спецификация','Импортируйте данные или добавьте позицию.');
  for(const {d,calculated} of rows){
    if(!String(d.Designation??'').trim())issue('error',d.id,'Отсутствует обозначение','Заполните обозначение в свойствах.');
    else{
      let k=String(d.Designation).trim().toLowerCase();
      if(!ds.has(k))ds.set(k,[]);
      ds.get(k).push(d)
    }
    if(!String(d.Name??'').trim())issue('error',d.id,'Отсутствует наименование','Заполните наименование.');
    if(!categories.includes(d.Category))issue('warning',d.id,'Категория изделия не определена','Выберите раздел спецификации.');
    if(d.Category==='Детали'&&!d.Material)issue('warning',d.id,'Не указан материал детали','Укажите материал по модели.');
    if(d.Mass!=null&&d.Mass!==''&&(!Number.isFinite(number(d.Mass))||number(d.Mass)<0))issue('warning',d.id,'Некорректная масса','Введите массу в килограммах.');
    if(drawingRequired(d)&&!linkedPdf.has(d.id))issue('warning',d.id,'Отсутствует PDF-чертёж','Загрузите PDF и привяжите его к компоненту.');
    if(d.FilePath&&p.source!=='demo'&&!filePaths.has(d.FilePath))issue('warning',d.id,'Исходный файл отсутствует в проекте','Дозагрузите '+d.FilePath);
    if(d.RequiredConfiguration&&d.Configuration!==d.RequiredConfiguration)issue('error',d.id,'Отсутствует требуемая конфигурация','Проверьте конфигурацию '+d.RequiredConfiguration);
    if(d.BOMRule&&!['show','hide','promote'].includes(String(d.BOMRule).toLowerCase()))issue('warning',d.id,'Неизвестное правило BOM','Проверьте способ представления подсборки.');
    if(d.QuantityOverride!=null){
      if(!isQty(d.QuantityOverride))issue('error',d.id,'Некорректное ручное количество','Исправьте переопределение.');else issue('info',d.id,'Количество переопределено вручную','Расчёт по дереву: '+calculated)
    }
    if(d.ReportedTotal!=null&&number(d.ReportedTotal)!==calculated)issue('warning',d.id,'Итог источника расходится с расчётом','Сверьте исходный итог и дерево.');
  }
  for(const a of ds.values())if(new Set(a.map(d=>d.FilePath||d.id)).size>1)for(const d of a)issue('error',d.id,'Обозначение повторяется у разных моделей','Уточните обозначение или идентичность модели.');
  for(const f of p.files.filter(f=>f.failed))issue('warning',f.link,'Не удалось обработать PDF '+f.path,'Загрузите исправленный файл.');
  for(const f of p.files.filter(f=>f.kind==='pdf'&&f.include!==false&&!f.failed)){
    let k=f.path.split('/').pop().toLowerCase();
    if(outputs.has(k))issue('error',f.link,'Совпадают имена выходных чертежей','Переименуйте файл или исключите его из комплекта.');
    outputs.set(k,true)
  }
  return {
    rows,
    forest,
    issues,
    errorIds:new Set(issues.filter(i=>i.severity==='error').map(i=>i.component)),
    errors:issues.filter(i=>i.severity==='error').length,
    warnings:issues.filter(i=>i.severity==='warning').length
  }
}
function projectModel(p){
  return validateProject(p,calculateBOM(p))
}
const BomEngine={calculate:calculateBOM},ValidationEngine={validate:validateProject};
const docTypes={
  bom:'Спецификация',
  parts:'Перечень деталей',
  standard:'Стандартные изделия',
  bought:'Покупные изделия',
  assembly:'Сборочные единицы',
  summary:'Сводный перечень',
  materials:'Ведомость материалов',
  register:'Реестр документации',
  check:'Отчёт проверки'
};
const groupOf={parts:'Детали',standard:'Стандартные изделия',bought:'Прочие изделия',assembly:'Сборочные единицы'};
function sortedRows(p,m){
  let arr=m.rows.slice();
  let group=p.settings.group&&p.settings.template==='eskd';
  const rank=d=>categories.includes(d.Category)?categories.indexOf(d.Category):99;
  return arr.sort((a,b)=>(group?rank(a.d)-rank(b.d):0)||(p.settings.sort==='original'?0:String(a.d[p.settings.sort]||'').localeCompare(String(b.d[p.settings.sort]||''),'ru',{numeric:true})))
}
function docRows(p,type,m=projectModel(p)){
  let s=p.settings,rows=[],headers=[],keys=[],entries=sortedRows(p,m);
  const fmt=v=>typeof v==='number'&&!Number.isFinite(v)?'':v??'';
  if(type==='check'){
    headers=['Уровень','Компонент','Проблема','Действие'];
    rows=m.issues.map(i=>[{error:'Ошибка',warning:'Предупреждение',info:'Сведения'}[i.severity],p.definitions.find(d=>d.id===i.component)?.Name||i.component,i.cause,i.action])
  }
  else if(type==='register'){
    headers=['Обозначение','Наименование','Тип','Файл','Листы','Формат','Ревизия','Статус'];
    rows=registry(p).map(r=>[r.d?.Designation,r.d?.Name,r.type,r.f?.path,r.f?.sheets,r.f?.format,r.d?.Revision,r.status])
  }
  else if(type==='materials'){
    headers=['Материал','Масса по известным данным, кг','Позиций без массы'];
    let groups=new Map;
    for(let {d,qty} of entries.filter(r=>r.d.Category==='Детали'||r.d.Category==='Материалы')){
      let k=d.Material||'Материал не указан',g=groups.get(k)||[k,0,0,0];
      if(Number.isFinite(number(d.Mass))&&number(d.Mass)>=0&&Number.isFinite(number(qty))){
        g[1]+=number(qty)*number(d.Mass);
        g[3]++
      }else g[2]++;
      groups.set(k,g)
    }
    rows=Array.from(groups.values(),v=>[v[0],v[3]?+v[1].toFixed(6):'',v[2]])
  }
  else {
    keys=type==='bom'?s.columns:type==='parts'?['Designation','Name','Quantity','Material','Mass','Drawing']:type==='bought'?['Name','Manufacturer','PartNumber','Standard','Quantity']:['Designation','Name','Configuration','Quantity','Unit'];
    headers=keys.map(k=>labels[k]);
    let last=null,pos=Number(s.numberStart)||1;
    for(const {d,qty} of entries){
      if(groupOf[type]&&d.Category!==groupOf[type])continue;
      if(type==='bom'&&s.group&&s.template==='eskd'&&last!==(d.Category||'Без категории')){
        last=d.Category||'Без категории';
        rows.push(keys.map((k,i)=>k==='Name'||(!keys.includes('Name')&&i===0)?last:''))
      }
      rows.push(keys.map(k=>k==='Quantity'?qty:k==='Position'?pos:k==='Source'?d.source:k==='Drawing'?p.files.filter(f=>f.link===d.id&&f.kind==='pdf'&&!f.failed).map(f=>f.path).join(', '):k==='Note'&&d.QuantityOverride!=null?[d.Note,'Количество задано вручную'].filter(Boolean).join(' · '):d[k]));
      pos++
    }
  }
  return {
    title:docTypes[type],
    headers,
    rows:rows.map(r=>r.map(fmt)),
    meta:{
      ...s,
      project:p.name,
      version:p.version,
      designation:s.designation||p.designation||'',
      draft:!s.strict,
      date:s.date||new Date().toISOString().slice(0,10),
      configuration:p.configuration
    }
  }
}
function registry(p){
  const defs=new Map(p.definitions.map(d=>[d.id,d]));
  let a=p.files.filter(f=>['pdf','slddrw'].includes(f.kind)).map(f=>({
    f,
    d:defs.get(f.link),
    type:f.kind==='pdf'?'PDF':'SLDDRW',
    status:f.failed?'Не удалось обработать':f.kind==='slddrw'?'Требует проверки':f.link?(f.demo?'Найден':'Загружен вручную'):'Требует проверки'
  }));
  const links=new Set(a.map(r=>r.d?.id));
  for(const {d} of calculateBOM(p).rows)if(!links.has(d.id))a.push({d,type:'PDF',status:drawingRequired(d)?'Отсутствует':'Не требуется'});
  return a
}
globalThis.Model={
  BomEngine,
  ValidationEngine,
  drawingRequired,
  categories,
  defaults,
  labels,
  uid,
  fresh,
  enrich,
  parseModel,
  projectModel,
  docRows,
  docTypes,
  sortedRows,
  registry,
  isOn,
  number,
  propSource
};
