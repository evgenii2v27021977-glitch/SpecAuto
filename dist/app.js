'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const assetUrl=path=>globalThis.SpecAutoAssets?.[path]||path;
const ic=n=>'<i data-lucide="'+n+'" aria-hidden="true"></i>';
const act=(a,t,i='',style='btn',v='')=>'<button type="button" class="'+style+'" data-act="'+a+'" data-val="'+esc(v)+'">'+(i?ic(i):'')+esc(t)+'</button>';
const icon=(a,title,i,v='')=>'<button type="button" class="iconbtn" title="'+esc(title)+'" aria-label="'+esc(title)+'" data-act="'+a+'" data-val="'+esc(v)+'">'+ic(i)+'</button>';
const opts=(vals,current)=>vals.map(v=>{
  let [k,t]=Array.isArray(v)?v:[v,v];
  return '<option value="'+esc(k)+'" '+(String(k)===String(current)?'selected':'')+'>'+esc(t)+'</option>'
}).join('');
const fld=(title,html)=>'<label class="field">'+esc(title)+html+'</label>';
const inp=(key,value='',type='text')=>'<input type="'+type+'" name="'+esc(key)+'" value="'+esc(value)+'">';
const chk=(key,value,checked,title)=>'<label class="check"><input type="checkbox" name="'+key+'" value="'+esc(value)+'" '+(checked?'checked':'')+'>'+esc(title)+'</label>';
const pill=(s,c='neutral')=>'<span class="pill '+c+'">'+esc(s)+'</span>';
const section=(title,body,actions='')=>'<section class="section"><div class="secthead"><h2>'+esc(title)+'</h2>'+actions+'</div>'+body+'</section>';
const heading=(title,desc,buttons='')=>'<div class="headrow"><div><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div><div class="flex">'+buttons+'</div></div>';
const empty=(title,desc,i='folder-open')=>'<div class="empty"><div class="tileicon">'+ic(i)+'</div><div><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p></div></div>';
const localGet=(k,d=null)=>{
  try{
    return JSON.parse(localStorage.getItem('specauto.'+k))??d
  }catch{
    return d
  }
};
const localSet=(k,v)=>localStorage.setItem('specauto.'+k,JSON.stringify(v));
let projects=[],p=null,page='home',rememberPage='',selected='',query='',category='',treeMode='tree',listType='parts',level='',sortKey='',descSort=false,treeClosed=new Set,checked=new Set,history=[],release=null,previewUrl='',pending=null,modalSubmit=null,projectFilter='all',lastToast,working=false;
let exportSel={types:['bom','parts','standard','bought','register','check'],formats:['pdf','xlsx'],drawings:true};
const navs={
  home:['Главная','layout-dashboard'],
  projects:['Мои проекты','folders'],
  tree:['Структура сборки','network'],
  bom:['Спецификация','table-2'],
  lists:['Перечни изделий','list-tree'],
  docs:['Документация','files'],
  issues:['Проверка проекта','list-checks'],
  export:['Экспорт','package-open'],
  settings:['Настройки','settings-2']
};
const nav=k=>'<button class="nav '+(page===k?'active':'')+'" data-act="nav" data-val="'+k+'">'+ic(navs[k][1])+navs[k][0]+'</button>';
function icons(){
  lucide.createIcons({attrs:{'aria-hidden':'true'}})
}
function toast(msg){
  $('#toast').textContent=msg;
  $('#toast').classList.add('show');
  clearTimeout(lastToast);
  lastToast=setTimeout(()=>$('#toast').classList.remove('show'),5000)
}
function dialog(title,body,footer='',submit=null){
  const el=$('#modal');
  el.innerHTML='<header class="dialoghead"><h2>'+esc(title)+'</h2>'+icon('close','Закрыть','x')+'</header><div class="dialogbody">'+body+'<div class="notice" role="alert" id="dialogerror"></div></div>'
  +(footer?'<footer class="dialogfoot">'+footer+'</footer>':'');
  modalSubmit=submit;
  if(!el.open)el.showModal();
  icons()
}
function closeDialog(){
  if($('#modal').open)$('#modal').close();
  modalSubmit=null;
  pending=null
}
function formDialog(t,body,fn,ok='Сохранить'){
  dialog(t,body,act('close','Отмена')+act('submit',ok,'','btn primary'),fn)
}
function errorMessage(e){
  const msg=e?.message||String(e);
  if($('#modal').open&&$('#dialogerror'))$('#dialogerror').textContent=msg;else toast(msg)
}
function searchBox(id,value,hint){
  return '<label class="searchwrap">'+ic('search')+'<input id="'+id+'" aria-label="'+esc(hint)+'" placeholder="'+esc(hint)+'" value="'+esc(value)+'"></label>'
}
function formatDate(s){
  return new Intl.DateTimeFormat('ru',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(s))
}
function size(n){
  return n<1024?n+' Б':n<1048576?(n/1024).toFixed(1)+' КБ':(n/1048576).toFixed(1)+' МБ'
}
function redraw(){
  document.documentElement.dataset.theme=localGet('theme','light');
  const name=navs[page][0];
  $('#app').innerHTML='<aside class="sidebar"><button class="brand" data-act="nav" data-val="home"><img src="'+assetUrl('assets/mark.svg')+'" alt=""><span>Spec<em>Auto</em></span></button><div class="navhead">Рабочая область</div>'
  +nav('home')
  +nav('projects')
  +'<div class="navhead">Инструменты проекта</div>'
  +['tree','bom','lists','docs','issues','export'].map(nav).join('')
  +'<div class="sidefoot">'
  +nav('settings')
  +'<div class="local"><i class="dot"></i>Локальный режим</div></div></aside><div class="shell"><header class="topbar"><div class="crumbs">'
  +icon('menu','Открыть навигацию','menu')
  +ic('panels-top-left')
  +'<span>Рабочая область</span>'
  +ic('chevron-right')
  +'<strong>'
  +esc(name)
  +'</strong></div><div class="right"><span class="ver">v1.0</span>'
  +icon('theme','Сменить тему',document.documentElement.dataset.theme==='dark'?'sun':'moon')
  +icon('help','Справка','circle-help')
  +'</div></header><main class="content" id="main"></main></div>';
  $('.crumbs button').classList.add('mobilemenu');
  let html=page==='home'?home():page==='projects'?projectPage():page==='settings'?settingsPage():workPage();
  $('#main').innerHTML=html;
  icons()
}
function demoCards(){
  return '<div class="demo-grid">'
  +DEMOS.map(d=>'<button class="demo" data-act="demo" data-val="'+esc(d.key)+'" title="Открыть демонстрационный проект"><div class="thumb"><img src="'+esc(assetUrl(d.asset))+'" alt=""><span class="open-mark">'+ic('box')
  +'</span></div><div class="details"><strong>'
  +esc(d.name)
  +'</strong><span class="mini">'
  +esc(d.designation)
  +'</span></div></button>').join('')
  +'</div>'
}
function projectTable(arr){
  return arr.length?'<div class="tablewrap"><table><thead><tr><th>Проект</th><th>Изменён</th><th>Компоненты</th><th>Ошибки</th><th>Документация</th><th></th></tr></thead><tbody>'
  +arr.map(pr=>{
    const m=projectModel(pr);
    return '<tr><td><button class="textbtn" data-act="open" data-val="'+esc(pr.id)+'">'+esc(pr.name)+'</button> '+(pr.source==='demo'?pill('Демо'):'')+'</td><td>'+formatDate(pr.modified)+'</td><td>'+m.rows.length+'</td><td>'
    +pill(m.errors,m.errors?'error':'ok')
    +'</td><td>'
    +esc(pr.release?.status||'В работе')
    +'</td><td>'
    +icon('projectmenu','Действия с проектом','ellipsis',pr.id)
    +'</td></tr>'
  }).join('')
  +'</tbody></table></div>':empty('Пока нет сохранённых проектов','Создайте проект или откройте одну из демонстрационных сборок.')
}
function home(){
  return heading('Рабочее пространство','Подготовка конструкторской документации',act('new','Новый проект','plus','btn primary'))+'<section class="hero"><img class="heroart" src="'+assetUrl('assets/gearbox.webp')
  +'" alt="Аксонометрический чертёж червячного редуктора"><div class="herotext"><div class="eyebrow">'
  +ic('scan-line')
  +'Модуль подготовки документации</div><h2>От сборки до спецификации</h2><p>Загрузите сборку SOLIDWORKS или таблицу компонентов, чтобы проверить состав и выпустить документацию.</p><div class="flex">'
  +act('importhome','Загрузить сборку','upload','','cad').replace('class=""','class="btn"')
  +act('importhome','Импортировать спецификацию','file-spreadsheet','btn alt','data')
  +'</div></div></section>'
  +section('Демонстрационные проекты',demoCards(),'<span class="mini">4 сборки</span>')
  +section('Последние проекты','<div class="panel">'+projectTable(projects.slice(0,4))+'</div>',act('nav','Все проекты','folders','textbtn','projects'))
  +'<section class="section"><details class="guide"><summary>'
  +ic('package')
  +'Как подготовить архив Pack and Go</summary><p>В SOLIDWORKS откройте основную сборку, выберите «Файл → Pack and Go», включите связанные чертежи и сохраните ZIP с исходной структурой папок. При работе без CAD-агента добавьте экспортированную спецификацию XLSX, CSV или JSON.</p></details></section>'
}
function projectPage(){
  const arr=projects.filter(x=>(projectFilter==='all'||(projectFilter==='demo')===(x.source==='demo'))&&x.name.toLowerCase().includes(query.toLowerCase()));
  return heading('Мои проекты','Проекты и рабочие копии демонстрационных сборок',act('new','Новый проект','plus','btn primary'))+'<div class="panel"><div class="tools">'+searchBox('search',query,'Найти проект')
  +'<select id="projectFilter">'
  +opts([['all','Все проекты'],['user','Пользовательские'],['demo','Демонстрационные']],projectFilter)
  +'</select></div>'
  +projectTable(arr)
  +'</div>'
  +section('Демонстрационные проекты',demoCards())
}
async function save(next,previous,keepHistory=true){
  next.modified=new Date().toISOString();
  next.version=(previous?.version||0)+1;
  next.release=null;
  await ProjectManager.save(next,previous?.version);
  if(previous&&keepHistory){
    history.push(previous);
    if(history.length>15)history.shift()
  }
  projects=[next,...projects.filter(x=>x.id!==next.id)];
  p=next;
  release=null;
  return next
}
async function mutate(fn){
  if(!p)throw Error('Сначала откройте проект.');
  let next=structuredClone(p);
  await fn(next);
  await save(next,p);
  redraw()
}
function openProject(pr,dest='bom'){
  p=pr;
  history=[];
  checked.clear();
  query='';
  category='';
  selected='';
  treeClosed.clear();
  release=null;
  sortKey='';
  page=dest;
  exportSel={types:['bom','parts','standard','bought','register','check'],formats:[...p.settings.formats],drawings:true};
  localSet('last',p.id);
  redraw()
}
async function openDemo(key){
  let prev=projects.find(x=>x.demoKey===key&&x.source==='demo');
  if(prev){
    closeDialog();
    openProject(prev,rememberPage||'bom');
    rememberPage='';
    return
  }
  let d=DEMOS.find(x=>x.key===key),pr=fresh(d.name);
  Object.assign(pr,parseModel(d,'Демо'),{source:'demo',demoKey:key,designation:d.designation});
  for(const f of d.drawings||[]){
    const res=await fetch(assetUrl(f.path));
    if(!res.ok)throw Error('Учебный чертёж недоступен.');
    pr.files.push({path:f.filename,kind:'pdf',demo:true,link:f.definitionId,blob:await res.blob(),include:true,sheets:f.sheets,format:f.format})
  }
  pr.log.push('Открыта учебная модель: '+d.name);
  await save(pr);
  closeDialog();
  openProject(pr,rememberPage||'bom');
  rememberPage=''
}
function chooseProject(dest){
  rememberPage=dest;
  dialog('Выберите проект','<div class="stack">'+projects.map(pr=>act('open',pr.name,'folder','btn',pr.id)).join('')+'</div><strong>Демонстрационные сборки</strong><div class="stack">'+DEMOS.map(d=>act('demo',d.name,'box','btn',d.key)).join('')
  +'</div>',act('new','Новый проект','plus','btn primary'))
}
function goto(k){
  if(!p&&!['projects','home','settings'].includes(k)){
    chooseProject(k);
    return
  }
  page=k;
  query='';
  category='';
  if(k!=='settings')rememberPage='';
  redraw()
}
function newProject(){
  formDialog('Новый проект',fld('Название проекта',inp('name',''))+'<div class="note">После создания добавьте сборку, спецификацию или начните с ручной позиции.</div>',async()=>{
    let n=$('#modal [name=name]').value.trim();
    if(!n)throw Error('Введите название проекта.');
    let pr=fresh(n);
    pr.settings=normalizeSettings(localGet('defaults',defaults));
    await save(pr);
    closeDialog();
    openProject(pr,rememberPage||'bom');
    rememberPage='';
    importDialog(false)
  },'Создать проект')
}
function workPage(){
  const m=projectModel(p);
  let header=heading(p.name,(p.source==='demo'?'Демонстрационный проект':'Пользовательский проект')+' · '+(p.configuration||'Конфигурация не указана')+' · Версия '+p.version,act('import','Добавить файлы','upload')+(page==='export'?'':act('nav','Выпуск','package-check','btn primary','export')));
  let stats=[[m.rows.length,'компонентов'],[m.forest.filter(x=>!x.skip).length,'вхождений'],[m.rows.filter(r=>r.d.Category==='Сборочные единицы').length,'подсборок'],[p.files.filter(f=>f.kind==='pdf'&&!f.failed).length,'PDF'],[m.errors,'ошибок'],[m.warnings,'предупр.']];
  const tabs=[['bom','Спецификация'],['tree','Дерево'],['lists','Перечни'],['docs','Документация'],['issues','Проверка'],['export','Экспорт']];
  return header+'<div class="metrics">'+stats.map(([n,l])=>'<div class="metric"><b>'+n+'</b><small>'+l+'</small></div>').join('')+'</div><div class="tabs">'
  +tabs.map(([k,t])=>act('nav',t,'','tab '+(page===k?'active':''),k)).join('')
  +'</div>'
  +({bom:bomPage,tree:treePage,lists:listsPage,docs:docsPage,issues:issuesPage,export:exportPage}[page])(m)
}
function propPanel(m){
  let d=p.definitions.find(d=>d.id===selected);
  if(!d)return '<aside class="panel props"><div class="flex"><span class="badgeicon">'+ic('sliders-horizontal')+'</span><strong>Свойства</strong></div><p class="muted">Выберите компонент в таблице или дереве сборки.</p></aside>';
  let issues=m.issues.filter(i=>i.component===d.id),os=p.occurrences.filter(o=>o.definitionId===d.id);
  let parents=os.map(o=>{
    let parent=p.occurrences.find(x=>x.id===o.parentId);
    return parent?p.definitions.find(x=>x.id===parent.definitionId)?.Name||parent.definitionId:p.name
  });
  return '<aside class="panel props">'+pill(d.Category||'Без категории')+'<h3>'+esc(d.Name||'Без наименования')+'</h3><div class="mono mini">'+esc(d.Designation||'Обозначение отсутствует')+'</div><dl>'
  +['Material','Mass','Configuration','FilePath','Revision','PartNumber'].map(k=>'<dt>'+labels[k]+'</dt><dd title="'+esc(propSource(d,k))+'">'+esc(d[k]??'—')+'</dd>').join('')
  +'<dt>Источник</dt><dd>'
  +esc(d.source)
  +'</dd><dt>Принадлежит</dt><dd>'
  +esc([...new Set(parents)].join(', '))
  +'</dd><dt>PDF</dt><dd>'
  +esc(p.files.filter(f=>f.link===d.id&&f.kind==='pdf').map(f=>f.path).join(', ')||'—')
  +'</dd></dl>'
  +act('edit','Изменить свойства','pencil','btn',d.id)
  +(issues.length?'<p>'+issues.map(i=>pill(i.cause,i.severity)).join(' ')+'</p>':'')
  +(page!=='tree'?act('locate','Найти в дереве','network','textbtn',d.id):'')
  +'</aside>'
}
function rowClass(id,m){
  return (id===selected?'picked ':'')+(m.errorIds.has(id)?'badcell':'')
}
function bomPage(m){
  let cols=p.settings.columns;
  const all=sortedRows(p,m);
  let rows=all.map((r,i)=>({...r,pos:i+Number(p.settings.numberStart)})).filter(({d})=>(!category||category===d.Category)&&[d.Designation,d.Name,d.Material].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase())));
  if(sortKey)rows.sort((a,b)=>String(a.d[sortKey]??(sortKey==='Position'?a.pos:a.qty)).localeCompare(String(b.d[sortKey]??(sortKey==='Position'?b.pos:b.qty)),'ru',{numeric:true})*(descSort?-1:1));
  let group='',body=rows.map(({d,qty,pos})=>{
    let h='';
    if(p.settings.group&&p.settings.template==='eskd'&&!sortKey&&group!==(d.Category||'Без категории')){
      group=d.Category||'Без категории';
      h='<tr class="group-row"><td colspan="'+(cols.length+1)+'">'+esc(group)+'</td></tr>'
    }
    return h+'<tr data-row="'+esc(d.id)+'" class="'+rowClass(d.id,m)+'"><td><input class="selrow" aria-label="Выбрать позицию" type="checkbox" value="'+esc(d.id)+'" '+(checked.has(d.id)?'checked':'')+'></td>'
    +cols.map(k=>{
      let v=k==='Position'?pos:k==='Quantity'?(Number.isFinite(Number(qty))?qty:'—'):k==='Source'?d.source:d[k];
      return '<td data-field="'+esc(k)+'" title="Двойной щелчок для редактирования" class="'+(k==='Designation'?'mono ':'')+(v==null||v===''?'cellblank':'')+'">'+esc(v==null||v===''?'—':v)
      +(k==='Quantity'&&d.QuantityOverride!=null?' '+pill('вручную','warning'):'')
      +'</td>'
    }).join('')
    +'</tr>'
  }).join('');
  return '<div class="workgrid"><div class="panel"><div class="tools">'+searchBox('search',query,'Поиск по спецификации')+'<select id="catFilter" aria-label="Раздел">'+opts([['','Все разделы'],...categories],category)+'</select>'
  +icon('columns','Настроить столбцы','columns-3')
  +icon('manual','Добавить ручную позицию','list-plus')
  +icon('undo','Отменить последнее изменение','undo-2')
  +icon('preview','Предпросмотр спецификации','file-text','bom')
  +(checked.size?act('bulk','Изменить ('+checked.size+')','pencil'):'')
  +'</div><div class="tablewrap"><table><thead><tr><th><input id="checkall" type="checkbox" aria-label="Выбрать показанные строки"></th>'
  +cols.map(k=>'<th>'+act('sort',labels[k], '','sortbutton',k)+'</th>').join('')
  +'</tr></thead><tbody>'
  +body
  +'</tbody></table></div>'
  +(!rows.length?empty('Нет позиций','Добавьте файлы, ручную позицию или измените фильтр.','table-2'):'')
  +'<div class="summarybar">Показано позиций: '
  +rows.length
  +' из '
  +m.rows.length
  +'</div></div>'
  +propPanel(m)
  +'</div>'
}
function treePage(m){
  const parentIds=new Set(m.forest.map(x=>x.o.parentId));
  let arr=treeMode==='summary'?m.rows.map(r=>({d:r.d,o:{id:'s'+r.d.id,Quantity:r.qty},total:r.qty,depth:0,skip:false})):m.forest;
  let hiding=-1;
  const rows=arr.map(r=>{
    if(r.depth<=hiding)hiding=-1;
    if(hiding>=0||treeMode==='top'&&r.depth>0)return '';
    const kids=parentIds.has(r.o.id);
    if(treeClosed.has(r.o.id)&&treeMode==='tree')hiding=r.depth;
    if(query&&!(r.d?.Name+' '+r.d?.Designation).toLowerCase().includes(query.toLowerCase()))return '';
    return '<div class="tree-row '+(r.skip?'off ':'')+(selected===r.d?.id?'picked':'')+'" data-row="'+esc(r.o.definitionId||r.d?.id)+'" style="padding-left:'+Math.min(160,12+18*r.depth)+'px">'
    +(kids&&treeMode==='tree'?icon('fold','Свернуть или развернуть',treeClosed.has(r.o.id)?'chevron-right':'chevron-down',r.o.id):'')
    +ic(kids?'boxes':'box')
    +'<div class="grow">'
    +esc(r.d?.Name||r.o.definitionId)
    +' <span class="mono">'
    +esc(r.d?.Designation)
    +'</span></div>'
    +esc(r.o.Quantity??'—')
    +' / Σ '
    +esc(Number.isFinite(r.total)?r.total:'—')
    +(r.skip?pill('Исключено'):'')
    +'</div>'
  }).join('');
  const roots=p.occurrences.filter(o=>o.parentId===null&&p.definitions.find(d=>d.id===o.definitionId)?.Category==='Сборочные единицы');
  return '<div class="workgrid"><div class="panel"><div class="tools"><select id="treeMode">'+opts([['tree','Дерево изделия'],['top','Верхний уровень'],['summary','Сводный перечень']],treeMode)+'</select>'
  +searchBox('search',query,'Найти компонент')
  +'<select id="rootId">'
  +opts([['','Всё изделие'],...roots.map(o=>[o.id,p.definitions.find(d=>d.id===o.definitionId)?.Name||o.id])],p.rootId)
  +'</select>'
  +((p.configurations||[]).length?'<select id="activeConfig">'+opts(p.configurations,p.configuration)+'</select>':'')
  +'</div>'
  +rows
  +act('files','Файлы и журнал импорта','folder-open','btn')
  +'<div class="summarybar">Количество во вхождении / Σ с учётом родительских подсборок</div></div>'
  +propPanel(m)
  +'</div>'
}
function simpleTable(h,rows){
  return '<div class="tablewrap"><table><thead><tr>'+h.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function listsPage(m){
  let doc=docRows(p,listType,m);
  return '<div class="panel"><div class="tools"><select id="listType">'+opts(Object.keys(docTypes).filter(k=>!['bom','check','register'].includes(k)).map(k=>[k,docTypes[k]]),listType)+'</select>'
  +act('preview','Предпросмотр PDF','file-text','btn',listType)
  +'</div>'
  +simpleTable(doc.headers,doc.rows)
  +'<div class="summarybar">Строк: '
  +doc.rows.length
  +'</div></div>'
}
function docsPage(){
  let rows=registry(p);
  return '<div class="panel"><div class="tools">'+act('import','Загрузить чертежи','upload','btn primary','pdf')+act('preview','Реестр PDF','file-text','btn','register')+act('files','Файлы и журнал','folder-open')
  +'</div><div class="tablewrap"><table><thead><tr><th>В комплект</th><th>Компонент / обозначение</th><th>Файл</th><th>Листы / формат</th><th>Рев.</th><th>Статус</th><th>Действия</th></tr></thead><tbody>'
  +rows.map(r=>'<tr><td>'+(r.f?.kind==='pdf'?'<input type="checkbox" class="docinclude" aria-label="Включить в комплект" value="'+esc(r.f.path)+'" '+(r.f.include!==false?'checked':'')+'>':'—')+'</td><td>'+esc(r.d?.Name||'Без привязки')
  +'<div class="mini">'
  +esc(r.d?.Designation)
  +'</div></td><td>'
  +esc(r.f?.path||'—')
  +'</td><td>'
  +esc(r.f?.sheets||'—')
  +' / '
  +esc(r.f?.format||'—')
  +'</td><td>'
  +esc(r.d?.Revision||'—')
  +'</td><td>'
  +pill(r.status,r.f?.failed?'error':/Отсутствует|проверки/.test(r.status)?'warning':r.f?'ok':'neutral')
  +'</td><td>'
  +(r.f?icon('bind','Привязать к компоненту','link',r.f.path)+(r.f.kind==='pdf'?icon('viewfile','Просмотреть PDF','eye',r.f.path):''):act('import','Загрузить','','textbtn','pdf'))
  +'</td></tr>').join('')
  +'</tbody></table></div></div>'
}
function issuesPage(m){
  let items=m.issues.filter(i=>!level||i.severity===level);
  return '<div class="panel"><div class="tools"><select id="level">'+opts([['','Все уровни'],['error','Критические ошибки'],['warning','Предупреждения'],['info','Сведения']],level)+'</select>'
  +act('preview','Отчёт проверки','file-text','btn','check')
  +'</div>'
  +(items.length?items.map(i=>'<div class="listrow issue '+i.severity+'"><div class="grow">'+pill(({error:'Ошибка',warning:'Предупреждение',info:'Сведения'})[i.severity],i.severity)+' <b>'+esc(i.cause)+'</b><small>'
  +esc(p.definitions.find(d=>d.id===i.component)?.Name||i.component)
  +' · '
  +esc(i.action)
  +'</small></div>'
  +(p.definitions.some(d=>d.id===i.component)?(i.cause.includes('PDF-чертёж')?act('attach','Привязать PDF','link','btn',i.component):i.cause.includes('Исходный файл')?act('import','Дозагрузить','upload'):act('edit','Исправить','pencil','btn',i.component)):act('import','Добавить данные','upload'))
  +'</div>').join(''):empty('Проверка пройдена','Для выбранного уровня замечаний нет.','circle-check'))
  +'</div>'
}
function exportPage(m){
  return '<div class="docgrid"><div class="panel pad"><h3>Состав выпуска</h3><div class="stack">'+Object.entries(docTypes).map(([k,t])=>chk('doctype',k,exportSel.types.includes(k),t)).join('')
  +chk('includeDrawings','1',exportSel.drawings,'Комплект доступных PDF-чертежей')
  +'</div></div><div class="panel pad"><h3>Параметры выпуска</h3><div class="stack"><div class="flex">'
  +['pdf','xlsx'].map(k=>chk('expformat',k,exportSel.formats.includes(k),k.toUpperCase())).join('')
  +'</div>'
  +fld('Режим выпуска','<select id="strict">'+opts([['1','Строгий выпуск'],['0','Черновой выпуск']],p.settings.strict?'1':'0')+'</select>')
  +'<div class="note">'
  +esc(m.errors?'Критических ошибок: '+m.errors+'. Исправьте их или выберите черновой выпуск.':'Критических ошибок нет. Предупреждений: '+m.warnings+'.')
  +'</div>'
  +act('settings','Настройки оформления','sliders-horizontal')
  +act('build','Сформировать комплект','package-check','btn primary')
  +'</div></div></div>'
  +(release?section('Результат выпуска','<div class="panel"><div class="tools">'+pill(release.status,release.status==='Выбранные документы сформированы'?'ok':'warning')+'<span class="mini">Версия '+release.version+'</span>'
  +act('zip','Скачать ZIP · '+size(release.archive.size),'download','btn primary')
  +'</div>'
  +release.files.map((f,i)=>'<div class="listrow">'+ic('file')+'<div class="grow fileline">'+esc(f.path)+'<small>Сформирован · '+size(f.blob.size)+'</small></div>'+icon('downloadfile','Скачать файл','download',String(i))+'</div>').join('')
  +'</div>'):'')
}
function colChecks(cols){
  const fields=['Format','Zone','Position','Designation','Name','Quantity','Note','Category','Material','Mass','Configuration','PartNumber','Source'];
  return '<div class="chips">'+fields.map(k=>chk('col',k,cols.includes(k),labels[k])).join('')+'</div>'
}
function getInputs(root){
  let values={};
  for(const el of root.querySelectorAll('[name]'))if(!['checkbox','radio'].includes(el.type))values[el.name]=el.value.trim();
  return values
}
function vals(name,root=document){
  return [...root.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>x.value)
}
function settingsPage(){
  let profiles=localGet('profiles',{}),s=p?.settings||normalizeSettings(localGet('defaults',defaults));
  return heading('Настройки','Оформление документов, профили и подключение CAD-обработчика')+'<div class="stack profilegrid"><div class="panel pad"><div class="secthead"><h2>Профиль оформления</h2>'
  +pill(p?p.name:'Настройки по умолчанию')
  +'</div><div class="tools"><select id="profilechoice">'
  +opts([['','Выберите профиль'],...Object.keys(profiles)],'')
  +'</select>'
  +act('loadprofile','Применить','check')
  +act('saveprofile','Сохранить профиль','bookmark-plus')
  +'</div><div id="settingfields" class="stack"><div class="formgrid">'
  +[['projectName','Название проекта',p?.name||''],['company','Предприятие',s.company],['designation','Обозначение изделия',s.designation||p?.designation||''],['developer','Разработчик',s.developer],['reviewer','Проверяющий',s.reviewer],['revision','Ревизия',s.revision],['date','Дата выпуска',s.date]].map(([k,t,v])=>fld(t,inp(k,v,k==='date'?'date':'text'))).join('')
  +[['template','Шаблон',[['eskd','Предварительный ЕСКД'],['bom','Универсальный BOM']]],['paper','Размер страницы',['A4','A3']],['orientation','Ориентация',[['landscape','Альбомная'],['portrait','Книжная']]],['sort','Сортировка',[['original','Исходный порядок'],['Designation','По обозначению'],['Name','По наименованию']]],['naming','Имена документов',[['document','Название документа'],['project','Проект и документ'],['designation','Обозначение и документ']]],['strict','Режим выпуска',[['1','Строгий'],['0','Черновой']]]].map(([k,t,o])=>fld(t,'<select name="'+k+'">'+opts(o,k==='strict'?(s.strict?'1':'0'):s[k])+'</select>')).join('')
  +fld('Первая позиция',inp('numberStart',s.numberStart,'number'))
  +'</div>'
  +chk('group','1',s.group,'Группировать по разделам ЕСКД')
  +'<strong>Столбцы спецификации</strong>'
  +colChecks(s.columns)
  +'<div class="chips">Форматы '
  +['pdf','xlsx'].map(k=>chk('fmt',k,s.formats.includes(k),k.toUpperCase())).join('')
  +'</div><div class="note">Предварительный шаблон использует разделы ЕСКД. Нормативная проверка соответствия ГОСТ требуется отдельно.</div><div>'
  +act('savesettings','Сохранить настройки','check','btn primary')
  +'</div></div></div><div class="panel pad"><h2>Локальный CAD-агент</h2><p class="muted">Для чтения SLDASM, SLDPRT и конвертации SLDDRW нужен лицензированный обработчик Windows. Укажите его адрес и запустите обработку в журнале файлов проекта.</p>'
  +fld('Адрес API анализа',inp('agentUrl',localGet('agent','http://127.0.0.1:5179/analyze')))
  +'<p>'
  +act('saveagent','Сохранить адрес','plug')
  +'</p></div></div>'
}
function readSettings(){
  let box=$('#settingfields'),v=getInputs(box);
  if(!vals('col',box).length)throw Error('Выберите хотя бы один столбец.');
  if(!vals('fmt',box).length)throw Error('Выберите формат выпуска.');
  if(!Number.isInteger(Number(v.numberStart))||Number(v.numberStart)<1)throw Error('Начальная позиция должна быть положительным целым числом.');
  return normalizeSettings({...v,group:vals('group',box).length>0,columns:vals('col',box),formats:vals('fmt',box),strict:v.strict==='1'})
}
function editDialog(id,focus='',manual=false){
  let d=manual?enrich({id:uid()},'Вручную'):p.definitions.find(d=>d.id===id);
  if(!d)throw Error('Определение компонента отсутствует.');
  const keys=['Designation','Name','Category','Material','Mass','Unit','Configuration','Format','Zone','Revision','Standard','Manufacturer','PartNumber','FilePath','Drawing','Note','ReportedTotal','BOMRule','RequiredConfiguration'];
  let os=p.occurrences.filter(o=>o.definitionId===d.id);
  const h=keys.map(k=>fld(labels[k]||'Требуемая конфигурация',k==='Category'?'<select name="Category">'+opts([['','Не задана'],...categories],d[k])+'</select>':inp(k,d[k]??''))).join('');
  formDialog(manual?'Ручная позиция':'Свойства компонента','<div class="formgrid">'+h+fld('Ручное переопределение итога',inp('QuantityOverride',d.QuantityOverride??''))
  +'</div><div class="note">Пустое переопределение сохраняет расчёт по дереву. Источник каждого изменённого поля будет отмечен как «Вручную».</div>'
  +chk('sup','1',isOn(d.Suppressed),'Подавлен')
  +chk('excl','1',isOn(d.ExcludedFromBOM),'Исключён из спецификации')+
  (manual?fld('Количество во вхождении',inp('newqty',1)):os.map((o,i)=>fld('Количество · '+o.id,inp('o'+i,o.Quantity??''))).join(''))
  +(!manual?'<details class="guide"><summary>Источники свойств</summary><p>'+keys.filter(k=>d[k]!=null&&d[k]!=='').map(k=>esc(labels[k]||k)+' — '+esc(propSource(d,k))).join('<br>')+'</p></details>':''),
  async()=>{
    let v=getInputs($('#modal'));
    await mutate(next=>{
      let target=manual?d:next.definitions.find(x=>x.id===id);
      if(manual){
        next.definitions.push(target);
        next.occurrences.push({id:uid(),definitionId:target.id,parentId:next.rootId||null,Quantity:v.newqty,source:'Вручную'})
      }
      for(const k of [...keys,'QuantityOverride','Suppressed','ExcludedFromBOM']){
        let value=k==='Suppressed'?!!vals('sup',$('#modal')).length:k==='ExcludedFromBOM'?!!vals('excl',$('#modal')).length:v[k];
        if(String(target[k]??'')!==String(value)){
          if(k==='QuantityOverride'&&value==='')delete target[k];else target[k]=value;
          target.sources[k]='Вручную'
        }
      }
      os.forEach((o,i)=>{
        if(String(o.Quantity??'')!==v['o'+i]){
          const t=next.occurrences.find(x=>x.id===o.id);
          t.Quantity=v['o'+i];
          t.source='Вручную'
        }
      });
      selected=target.id
    });
    closeDialog();
    redraw()
  },manual?'Добавить позицию':'Сохранить');
  if(focus){
    let el=$('#modal [name="'+(focus==='Quantity'?'QuantityOverride':focus)+'"]');
    if(el)el.focus()
  }
}
function bulkDialog(){
  formDialog('Массовое редактирование','<div class="note">Выбрано позиций: '+checked.size+'</div>'+fld('Свойство','<select name="k">'+opts(['Material','Category','Unit','Revision','Note'].map(k=>[k,labels[k]]),'Material')+'</select>')
  +fld('Новое значение',inp('value')),async()=>{
    const {k,value}=getInputs($('#modal'));
    if(k==='Category'&&!categories.includes(value))throw Error('Введите название раздела ЕСКД.');
    await mutate(n=>n.definitions.filter(d=>checked.has(d.id)).forEach(d=>{
      d[k]=value;
      d.sources[k]='Вручную'
    }));
    checked.clear();
    closeDialog();
    redraw()
  })
}
function importDialog(create=false,kind=''){
  let files=[];
  const title=kind==='pdf'?'Загрузка чертежей':kind==='cad'?'Загрузка сборки':'Импорт данных';
  formDialog(title,(create?fld('Название нового проекта',inp('projectname','')):'')+'<label id="drop" class="drop">'+ic('upload-cloud')
  +'<strong>Перетащите файлы или выберите с диска</strong><small>ZIP Pack and Go, SLDASM, SLDPRT, SLDDRW, XLSX, CSV, JSON, PDF</small><input id="uploads" type="file" multiple accept=".zip,.sldasm,.sldprt,.slddrw,.xlsx,.csv,.json,.pdf" hidden></label><div id="pickedfiles" class="mini"></div><div class="note">До 32 МиБ на файл и 96 МиБ на проект. Переносимый JSON с вложениями — до 160 МиБ. Нативная сборка передаётся CAD-агенту только по отдельной команде.</div><details class="guide"><summary>Скачать образец спецификации</summary><p>'
  +['xlsx','csv','json'].map(k=>'<a href="'+esc(assetUrl('data/three-supports.'+k))+'" download="three-supports.'+k+'">Образец '+k.toUpperCase()+'</a>').join(' · ')
  +'</p></details>',async()=>{
    if(!files.length)throw Error('Выберите файлы.');
    let pr=create?fresh($('#modal [name=projectname]').value.trim()||files[0].name.replace(/\.[^.]+$/,'')):structuredClone(p);
    if(create)pr.settings=normalizeSettings(localGet('defaults',defaults));
    const pack=await unpack(files);
    if(!pack.files.length)throw Error('Нет поддерживаемых файлов.');
    let candidates=pack.files.filter(f=>['xlsx','csv','json'].includes(f.kind)&&!f.path.endsWith('/manifest.json'));
    let state={create,pr,files:pack.files,log:pack.log,candidates,source:null,raw:null,model:null,sheets:[],idx:0};
    if(kind==='pdf'&&selected&&pack.files.filter(f=>f.kind==='pdf').length===1)pack.files.find(f=>f.kind==='pdf').link=selected;
    pending=state;
    if(!candidates.length){
      await commitImport(state);
      return
    }
    sourceDialog(state)
  },'Продолжить');
  const show=arr=>{
    files=[...arr];
    $('#pickedfiles').textContent=files.map(f=>f.name+' · '+size(f.size)).join(' / ');
    if(create&&!$('#modal [name=projectname]').value&&files[0])$('#modal [name=projectname]').value=files[0].name.replace(/\.[^.]+$/,'')
  };
  $('#uploads').onchange=e=>show(e.target.files);
  let drop=$('#drop');
  drop.ondragover=e=>{
    e.preventDefault();
    drop.classList.add('over')
  };
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{
    e.preventDefault();
    drop.classList.remove('over');
    show(e.dataTransfer.files)
  }
}
function sourceDialog(s){
  formDialog('Источник структуры',fld('Таблица или структурированная модель','<select name="source">'+opts(s.candidates.map((f,i)=>[i,f.path]),Math.max(0,s.candidates.findIndex(f=>f.path.split('/').pop()==='project.json')))+'</select>')
  +'<div class="note">Выбранный источник определяет дерево и спецификацию. Остальные файлы сохраняются в проекте.'
  +(s.pr.definitions.length?' '+(s.pr.source==='demo'?'Для собственной модели будет создан отдельный проект.':'Импорт заменит текущую модель. Изменение можно отменить.')+'':'')
  +'</div>',async()=>{
    s.source=s.candidates[Number($('#modal [name=source]').value)];
    let f=s.source;
    if(f.kind==='json'){
      let raw=f.portableRaw||JSON.parse((await f.blob.text()).replace(/^\ufeff/,''));
      if(Array.isArray(raw)){
        if(!raw.length||raw.some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('Ожидается непустой массив записей.');
        let keys=[...new Set(raw.flatMap(x=>Object.keys(x)))];
        s.sheets=[{name:'Данные JSON',rows:[keys,...raw.map(x=>keys.map(k=>x[k]??''))]}];
        mappingDialog(s);
        return
      }
      s.raw=raw;
      s.model=parseModel(raw,'JSON');
      await commitImport(s)
    }else{
      if(f.kind==='csv'){
        let b=await f.blob.arrayBuffer(),txt;
        try{
          txt=new TextDecoder('utf-8',{fatal:true}).decode(b)
        }catch{
          txt=new TextDecoder('windows-1251').decode(b)
        }
        s.sheets=[{name:'CSV',rows:csv(txt)}]
      }else s.sheets=await TemplateEngine.readXlsx(new Uint8Array(await f.blob.arrayBuffer()));
      if(!s.sheets.length)throw Error('В книге нет листов.');
      mappingDialog(s)
    }
  },'Прочитать источник')
}
function mappingDialog(s){
  let sh=s.sheets[s.idx];
  let hdrIndex=s.headerIndex??0;
  const headers=sh.rows[hdrIndex]||[],ks=Object.keys(labels).filter(k=>!['Position','Source'].includes(k));
  formDialog('Сопоставление столбцов','<div class="formgrid">'+fld('Лист','<select id="sheetidx">'+opts(s.sheets.map((sh,i)=>[i,sh.name]),s.idx)+'</select>')
  +fld('Строка заголовков','<select id="headidx">'+opts(sh.rows.slice(0,Math.min(40,sh.rows.length)).map((r,i)=>[i,(i+1)+' · '+r.filter(Boolean).join(' ').slice(0,36)]),hdrIndex)+'</select>')
  +'</div><div class="mini">Источник · '
  +esc(s.source.path)
  +' · строк после заголовка: '
  +Math.max(0,sh.rows.length-hdrIndex-1)
  +'</div><div class="formgrid">'
  +Array.from(headers,(h,i)=>fld(String(h||'Столбец '+(i+1)),'<select class="mapcol">'+opts([['','Пропустить'],...ks.map(k=>[k,labels[k]])],guess(h))+'</select>')).join('')
  +'</div>',async()=>{
    s.model=tableModel(sh.rows.slice(hdrIndex+1),$$('#modal .mapcol').map(x=>x.value),s.source.kind.toUpperCase());
    await commitImport(s)
  },'Импортировать');
  $('#sheetidx').onchange=e=>{
    s.idx=+e.target.value;
    s.headerIndex=0;
    mappingDialog(s)
  };
  $('#headidx').onchange=e=>{
    s.headerIndex=+e.target.value;
    mappingDialog(s)
  }
}
async function commitImport(s){
  let pr=structuredClone(s.pr);
  if(!s.create&&pr.source==='demo'&&s.model){
    pr=fresh(s.source.path.split('/').pop().replace(/\.[^.]+$/,''));
    s.create=true
  }
  let assets=[...s.files];
  if(s.raw){
    const raw=s.raw;
    if(raw.attachments)assets.push(...await restoreAttachments(raw));
    if(s.create){
      pr.name=String(raw.name||pr.name);
      pr.designation=String(raw.designation||'');
      pr.settings=normalizeSettings(raw.settings||pr.settings);
      if(raw.source==='demo'){
        pr.source='demo';
        pr.log.push('Импортирован переносимый демонстрационный проект.')
      }
    }
  }
  if(s.model){
    Object.assign(pr,s.model);
    pr.rootId='';
    pr.dataSource=s.source.path;
    if(pr.source!=='demo')pr.source=String(s.raw?.source||s.source.kind.toUpperCase());
    pr.log.push('Прочитан источник '+s.source.path+' · '+pr.definitions.length+' определений, '+pr.occurrences.length+' вхождений.')
  }
  for(const f of assets){
    if(f.kind==='pdf')await inspectDrawing(f);
    if(s.raw&&f===s.source&&s.raw.attachments)continue;
    const existing=pr.files.find(x=>x.path===f.path);
    if(existing)Object.assign(existing,f);else pr.files.push(f)
  }
  if(pr.files.reduce((sum,f)=>sum+(f.blob?.size||0),0)>MAX_TOTAL||pr.files.length>MAX_FILES)throw Error('Превышен лимит проекта.');
  for(const f of pr.files.filter(x=>x.kind==='pdf'&&!x.link)){
    const ds=pr.definitions.filter(d=>d.Drawing&&(d.Drawing===f.path||d.Drawing===f.path.split('/').pop()));
    if(ds.length===1)f.link=ds[0].id
  }
  const native=pr.files.filter(f=>f.kind==='sldasm');
  if(native.length&&!pr.cadRoot)pr.cadRoot=native[0].path;
  pr.log.push(...s.log,...s.files.map(f=>f.path+' · '+size(f.blob.size)+(f.kind.startsWith('sld')?' · сохранён, CAD-анализ не выполнен':'')));
  if(s.raw?.rootId&&pr.occurrences.some(o=>o.id===s.raw.rootId))pr.rootId=s.raw.rootId;
  const was=s.create?undefined:p;
  await save(pr,was);
  closeDialog();
  const dest=s.model?'bom':s.files.some(f=>f.kind==='pdf')?'docs':'tree';
  if(s.create)openProject(pr,dest);else{
    page=dest;
    checked.clear();
    selected='';
    redraw()
  }
  if(native.length&&!s.model)fileDialog();else toast('Файлы сохранены. Проверка проекта завершена.')
}
function fileDialog(){
  const native=p.files.filter(f=>f.kind==='sldasm');
  dialog('Файлы проекта и журнал',(native.length?'<div class="note">Нативные файлы сохранены. Для анализа сборки требуется доступный CAD-агент. Также можно импортировать XLSX, CSV или JSON.</div>'
  +fld('Основная сборка','<select id="cadroot">'+opts(native.map(f=>f.path),p.cadRoot)+'</select>')
  +fld('Конфигурация для CAD-агента',inp('cadconf',p.configuration))
  +act('cad','Передать CAD-файлы локальному агенту','plug'):''
  )+simpleTable(['Путь файла','Размер'],p.files.map(f=>[f.path,size(f.blob?.size||0)]))
  +'<details class="guide" open><summary>Журнал импорта</summary><p>'
  +p.log.map(esc).join('<br>')
  +'</p></details>',act('import','Добавить файлы','upload','btn primary'))
}
function help(){
  dialog('Справка SpecAuto','<div class="stack"><strong>Работа с собственной сборкой</strong><div>1. Создайте проект и загрузите ZIP Pack and Go либо спецификацию XLSX, CSV или JSON.</div><div>2. Выберите источник, сопоставьте столбцы и проверьте дерево. Двойной щелчок по ячейке открывает её свойства.</div><div>3. Привяжите PDF-чертежи, исправьте ошибки и сформируйте выбранные документы в разделе «Экспорт».</div><div class="note">Проекты сохраняются в этом браузере. Переносимый JSON со вложениями доступен в меню проекта.</div></div>',act('close','Понятно','','btn primary'))
}
function menuProject(pr){
  dialog(pr.name,'<div class="stack">'
  +[['rename','Переименовать','pencil'],['copy','Создать копию','copy'],['portable','Скачать переносимый JSON','download'],['delete','Удалить проект','trash-2']].map(([a,t,i])=>act(a,t,i,'btn '+(a==='delete'?'danger':''),pr.id)).join('')
  +'</div>')
}
const actions={
  attach:id=>{
    selected=id;
    goto('docs');
    if(!p.files.some(f=>f.kind==='pdf'&&!f.link))importDialog(false,'pdf');else toast('Выберите PDF и нажмите «Привязать к компоненту».')
  },
  prevpage:()=>paintPage(pdfSession.index-1),
  nextpage:()=>paintPage(pdfSession.index+1),
  nav:goto,
  open:id=>{
    const pr=projects.find(x=>x.id===id);
    closeDialog();
    openProject(pr,rememberPage||'bom');
    rememberPage=''
  },
  new:newProject,
  demo:openDemo,
  menu:()=>$('.sidebar').classList.toggle('show'),
  close:()=>{
    rememberPage='';
    closeDialog()
  },
  theme:()=>{
    localSet('theme',localGet('theme','light')==='light'?'dark':'light');
    redraw()
  },
  help,
  importhome:k=>importDialog(true,k),
  import:k=>importDialog(false,k),
  files:fileDialog,
  settings:()=>goto('settings'),
  submit:()=>modalSubmit?.(),
  sort:k=>{
    descSort=sortKey===k?!descSort:false;
    sortKey=k;
    redraw()
  },
  manual:()=>editDialog('', '',true),
  edit:id=>editDialog(id),
  bulk:bulkDialog,
  fold:id=>{
    if(treeClosed.has(id))treeClosed.delete(id);else treeClosed.add(id);
    redraw()
  },
  locate:id=>{
    selected=id;
    treeMode='tree';
    treeClosed.clear();
    goto('tree');
    document.querySelector('.tree-row.picked')?.scrollIntoView({block:'center'})
  },
  undo:async()=>{
    if(!history.length){
      toast('Нет изменений для отмены.');
      return
    }
    const old=history[history.length-1];
    await save(structuredClone(old),p,false);
    history.pop();
    checked.clear();
    redraw();
    toast('Изменение отменено.')
  },
  columns:()=>formDialog('Столбцы спецификации',colChecks(p.settings.columns),async()=>{
    let cols=vals('col',$('#modal'));
    if(!cols.length)throw Error('Выберите столбцы.');
    await mutate(n=>n.settings.columns=cols);
    closeDialog()
  }),
  preview:async t=>{
    let doc=docRows(p,t),invalid=p.settings.strict&&projectModel(p).errors>0;
    doc.meta.draft||=invalid;
    await showPdf(await TemplateEngine.pdf(doc),(doc.meta.draft?'Черновик · ':'')+docTypes[t])
  },
  projectmenu:id=>menuProject(projects.find(x=>x.id===id)),
  rename:id=>{
    let old=projects.find(x=>x.id===id);
    formDialog('Переименовать проект',fld('Название',inp('name',old.name)),async()=>{
      let name=$('#modal [name=name]').value.trim();
      if(!name)throw Error('Введите название.');
      let n={...old,name,version:old.version+1,modified:new Date().toISOString(),release:null};
      await ProjectManager.save(n,old.version);
      projects=[n,...projects.filter(x=>x.id!==id)];
      if(p?.id===id){
        p=n;
        history=[];
        release=null
      }
      closeDialog();
      redraw()
    })
  },
  copy:async id=>{
    let n=structuredClone(projects.find(x=>x.id===id));
    n.id=uid();
    n.name+=' — копия';
    delete n.demoKey;
    n.version=1;
    n.modified=new Date().toISOString();
    n.release=null;
    await ProjectManager.save(n);
    projects.unshift(n);
    closeDialog();
    redraw();
    toast('Создана копия проекта.')
  },
  portable:async id=>{
    let pr=projects.find(x=>x.id===id);
    download(safeName(pr.name)+'.json',JSON.stringify(await portable(pr)),'application/json');
    closeDialog()
  },
  delete:id=>{
    const pr=projects.find(x=>x.id===id);
    formDialog('Удалить проект?', '<p>Проект «'+esc(pr.name)+'» и его вложения будут удалены из этого браузера.</p>',async()=>{
      await ProjectManager.remove(id);
      projects=projects.filter(x=>x.id!==id);
      if(p?.id===id){
        p=null;
        history=[];
        release=null;
        localSet('last',null)
      }
      page='projects';
      closeDialog();
      redraw()
    },'Удалить проект')
  },
  bind:path=>{
    const f=p.files.find(x=>x.path===path);
    formDialog('Привязка чертежа','<div class="note">'+esc(f.path)+'</div>'+fld('Компонент','<select name="link">'+opts([['','Без привязки'],...p.definitions.map(d=>[d.id,(d.Designation||'')+' · '+(d.Name||d.id)])],f.link)+'</select>')
    +fld('Листов (если известно)',inp('sheets',f.sheets||'','number'))
    +fld('Формат',inp('format',f.format||'')),async()=>{
      let v=getInputs($('#modal'));
      if(v.sheets&&(!Number.isInteger(+v.sheets)||+v.sheets<1))throw Error('Введите положительное целое число листов.');
      await mutate(n=>Object.assign(n.files.find(x=>x.path===path),v));
      closeDialog()
    })
  },
  viewfile:async path=>{
    let f=p.files.find(x=>x.path===path);
    if(f.failed||!f.blob)throw Error('Не удалось прочитать PDF. Загрузите исправленный файл.');
    await showPdf(f.blob,f.path)
  },
  build:async()=>{
    let current=p,sel=structuredClone(exportSel);
    toast('Формируются документы…');
    const built=await releaseFiles(current,sel.types,sel.formats,sel.drawings);
    if(p?.id!==current.id||p.version!==current.version)throw Error('Модель изменилась. Повторите выпуск.');
    let n={...p,release:{version:p.version,time:built.time,status:built.status}};
    await ProjectManager.save(n,p.version);
    p=n;
    projects=projects.map(x=>x.id===p.id?n:x);
    release=built;
    redraw();
    toast('Документы сформированы.');
    document.querySelector('.section:last-child')?.scrollIntoView({block:'start',behavior:'smooth'})
  },
  zip:()=>download(safeName(p.name)+'_v'+release.version+'.zip',release.archive),
  downloadfile:i=>{
    let f=release.files[Number(i)];
    download(f.path.split('/').pop(),f.blob)
  },
  savesettings:async()=>{
    let s=readSettings(),name=$('[name=projectName]').value.trim();
    if(p){
      if(!name)throw Error('Введите название проекта.');
      await mutate(n=>{
        n.settings=s;
        n.name=name
      });
      exportSel.formats=s.formats.slice()
    }else localSet('defaults',s);
    toast('Настройки сохранены.')
  },
  saveprofile:()=>{
    let s=readSettings();
    formDialog('Сохранить профиль',fld('Название профиля',inp('profile')),async()=>{
      let n=$('#modal [name=profile]').value.trim();
      if(!n)throw Error('Введите название профиля.');
      let all=localGet('profiles',{});
      localSet('profiles',{...all,[n]:s});
      closeDialog();
      redraw();
      toast('Профиль сохранён.')
    })
  },
  loadprofile:async()=>{
    let s=localGet('profiles',{})[$('#profilechoice').value];
    if(!s)throw Error('Выберите профиль.');
    if(p){
      await mutate(n=>n.settings=normalizeSettings(s));
      exportSel.formats=p.settings.formats.slice()
    }else{
      localSet('defaults',normalizeSettings(s));
      redraw()
    }
    toast('Профиль применён.')
  },
  saveagent:()=>{
    let u=new URL($('[name=agentUrl]').value);
    if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Допустим только адрес локального агента HTTP(S).');
    localSet('agent',u.href);
    toast('Адрес сохранён.')
  },
  cad:async()=>{
    let root=$('#cadroot').value,conf=$('#modal [name=cadconf]').value,agent=localGet('agent','http://127.0.0.1:5179/analyze');
    formDialog('Передать файлы CAD-агенту?','<div class="note">'+esc(agent)+'</div><p>Агент получит нативные файлы текущего проекта для анализа сборки «'+esc(root)+'». Полученная модель заменит состав проекта.</p>',async()=>{
      let model;
      try{
        model=await CadAdapter.analyze(agent,p.files,root,conf)
      }catch(e){
        throw Error('Анализ не выполнен. Проверьте Windows-агент и разрешение локального подключения или импортируйте XLSX, CSV, JSON. '+e.message)
      }
      await mutate(n=>{
        let {attachments,...data}=model;
        Object.assign(n,data,{rootId:'',cadRoot:root});
        if(n.source!=='demo')n.source='CAD';
        for(const a of attachments){
          const old=n.files.find(f=>f.path===a.path);
          if(old)Object.assign(old,a);else n.files.push(a)
        }
        n.log.push('CAD-анализ: '+root+' · '+n.definitions.length+' компонентов.')
      });
      closeDialog();
      goto('bom')
    },'Передать и проанализировать')
  }
};
document.addEventListener('click',async e=>{
  let b=e.target.closest('[data-act]');
  if(b){
    if(working)return;
    let fn=actions[b.dataset.act];
    if(!fn)return;
    try{
      working=true;
      const result=fn(b.dataset.val);
      if(result?.then){
        b.disabled=true;
        await result
      }
    }catch(err){
      errorMessage(err)
    }finally{
      working=false;
      if(b.isConnected)b.disabled=false
    }
    return
  }
  let row=e.target.closest('[data-row]');
  if(row&&!e.target.closest('input,select,a')){
    selected=row.dataset.row;
    $$('[data-row].picked').forEach(el=>el.classList.remove('picked'));
    row.classList.add('picked');
    let props=$('.props');
    if(props){
      props.outerHTML=propPanel(projectModel(p));
      icons()
    }
  }
});
document.addEventListener('dblclick',e=>{
  const row=e.target.closest('tr[data-row]'),cell=e.target.closest('[data-field]');
  if(row&&cell)editDialog(row.dataset.row,cell.dataset.field)
});
document.addEventListener('input',e=>{
  if(e.target.id==='search'){
    query=e.target.value;
    let pos=e.target.selectionStart;
    redraw();
    $('#search').focus();
    $('#search').setSelectionRange(pos,pos)
  }
});
document.addEventListener('change',async e=>{
  const t=e.target;
  try{
    if(t.classList.contains('selrow')){
      if(t.checked)checked.add(t.value);else checked.delete(t.value);
      redraw()
    }
    else if(t.id==='checkall'){
      $$('.selrow').forEach(x=>{
        if(t.checked)checked.add(x.value);else checked.delete(x.value)
      });
      redraw()
    }
    else if(t.id==='catFilter'){
      category=t.value;
      redraw()
    }else if(t.id==='level'){
      level=t.value;
      redraw()
    }else if(t.id==='projectFilter'){
      projectFilter=t.value;
      redraw()
    }else if(t.id==='treeMode'){
      treeMode=t.value;
      redraw()
    }else if(t.id==='listType'){
      listType=t.value;
      redraw()
    }
    else if(t.id==='cadroot')await mutate(n=>n.cadRoot=t.value);else if(t.id==='rootId')await mutate(n=>n.rootId=t.value);else if(t.id==='activeConfig')await mutate(n=>n.configuration=t.value);else if(t.id==='strict')await mutate(n=>n.settings.strict=t.value==='1');else if(t.classList.contains('docinclude'))await mutate(n=>n.files.find(x=>x.path===t.value).include=t.checked);
    else if(['doctype','expformat','includeDrawings'].includes(t.name)){
      exportSel={types:vals('doctype'),formats:vals('expformat'),drawings:vals('includeDrawings').length>0};
      release=null;
      redraw()
    }
  }catch(err){
    errorMessage(err);
    redraw()
  }
});
$('#modal').addEventListener('close',()=>{
  if($('#modal').open)return;
  if(pdfSession){
    pdfSession.doc.destroy();
    pdfSession=null
  }
  $('#modal').style.width='';
  if(previewUrl){
    URL.revokeObjectURL(previewUrl);
    previewUrl=''
  }
});
(async()=>{
  try{
    projects=(await ProjectManager.list()).sort((a,b)=>b.modified.localeCompare(a.modified));
    p=projects.find(x=>x.id===localGet('last'))||null;
    redraw()
  }catch(e){
    redraw();
    toast('Хранилище проектов недоступно: '+e.message)
  }
})();
