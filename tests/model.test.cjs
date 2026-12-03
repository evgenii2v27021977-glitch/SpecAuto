'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.resolve(__dirname,'../dist');
global.JSZip = require(path.join(dir,'vendor/jszip.min.js'));
for (const file of ['vendor/specauto-font.js','templates.js','model.js','io.js','release.js','demos.js'])
  vm.runInThisContext(fs.readFileSync(path.join(dir,file),'utf8'),{filename:file});
const example = JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/three-supports.json')));
const sample = () => Object.assign(fresh('Контроль'),parseModel(example));
const qty = (p,id) => projectModel(p).rows.find(r=>r.d.id===id)?.qty;
test('Простая и повторяющаяся сборка',()=>{
 const p=sample();p.occurrences[0].Quantity=1;
 assert.equal(qty(p,'bolt'),4);p.occurrences.push({...p.occurrences[1],id:'extra'});
 assert.equal(qty(p,'bolt'),8);
});
test('Вложенное умножение, включая повтор внешнего узла',()=>{
 const p=sample();assert.equal(qty(p,'bolt'),12);
 p.occurrences.push({id:'outer',parentId:null,definitionId:'outerModel',Quantity:2});
 p.definitions.push(enrich({id:'outerModel',Name:'Изделие',Designation:'X',Category:'Сборочные единицы'},'Тест'));
 p.occurrences[0].parentId='outer';assert.equal(qty(p,'bolt'),24);
});
test('Уникальность определяется моделью и конфигурацией',()=>{
 const map=['FilePath','Configuration','Name','Designation','Quantity'];
 const model=tableModel([['a.sldprt','A','Вал','A',1],['a.sldprt','B','Вал','A',2],['b.sldprt','A','Вал','B',3]],map,'CSV');
 assert.equal(model.definitions.length,3);assert.equal(projectModel({...fresh(),...model}).rows.length,3);
});
test('Подавление и исключение учитывают потомков',()=>{
 for(const flag of ['Suppressed','ExcludedFromBOM']){const p=sample();p.occurrences[0][flag]=true;assert.equal(projectModel(p).rows.length,0)}
 const rows=tableModel([['id','X',true,2],['id','X',false,3]],['definitionId','Name','Suppressed','Quantity'],'CSV');
 assert.equal(projectModel({...fresh(),...rows}).rows[0].qty,3);
});
test('Конфигурация корня и специальные правила BOM',()=>{
 const p=sample();p.occurrences[1].rootConfiguration='Запасная';assert.equal(qty(p,'bolt'),undefined);
 p.configuration='Запасная';assert.equal(qty(p,'bolt'),12);p.definitions[0].BOMRule='hide';assert.equal(qty(p,'bolt'),undefined);
 p.definitions[0].BOMRule='promote';assert.equal(qty(p,'bolt'),12);assert.equal(qty(p,'support'),undefined);
});
test('Ошибки, обязательные свойства, документы, пересчёт после исправления',()=>{
 const p=sample(),d=p.definitions.find(d=>d.id==='roller');d.Designation=p.definitions[0].Designation;
 d.Material='';d.RequiredDrawing=true;assert.equal(projectModel(p).errors,2);
 assert.ok(projectModel(p).issues.some(i=>i.cause.includes('материал')));assert.ok(projectModel(p).issues.some(i=>i.cause.includes('PDF-чертёж')));
 d.Designation='R';d.Material='Сталь 20';p.files.push({path:'r.pdf',kind:'pdf',link:d.id});
 assert.equal(projectModel(p).errors,0);assert.equal(projectModel(p).warnings,0);
 d.QuantityOverride=5;assert.equal(qty(p,'roller'),5);assert.equal(projectModel(p).rows.find(r=>r.d.id==='roller').calculated,3);
});
test('Циклы, пропуски родителей и некорректное количество',()=>{
 const p=sample();p.occurrences[0].parentId='o-bolt';assert.ok(projectModel(p).issues.some(i=>i.cause.includes('Циклическая')));
 p.occurrences[0].parentId='lost';assert.ok(projectModel(p).issues.some(i=>i.cause.includes('родительская')));
 p.occurrences[0].parentId=null;p.occurrences[1].Quantity=null;assert.ok(Number.isNaN(qty(p,'bolt')));assert.ok(projectModel(p).errors>0);
});
test('Реальный импорт CSV и JSON',()=>{
 const lines=csv(fs.readFileSync(path.join(__dirname,'../examples/three-supports.csv'),'utf8'));
 const p={...fresh(),...tableModel(lines.slice(1),lines[0].map(guess),'CSV')};
 assert.equal(projectModel(p).rows.find(r=>r.d.Name==='Болт М8×25').qty,12);
 assert.equal(qty(sample(),'bolt'),12);assert.throws(()=>parseModel({definitions:[]}));
 assert.deepEqual(csv('Name;Note\r\n"Вал";"два; слова\nи ""текст"""')[1],['Вал','два; слова\nи "текст"']);
});
test('Нативный файл без CAD-агента не получает синтетический состав',async()=>{
 const pack=await unpack([new File(['native placeholder'],'Редуктор.SLDASM')]);
 const p=fresh();p.files=pack.files;assert.equal(p.files[0].kind,'sldasm');assert.equal(projectModel(p).rows.length,0);
 await assert.rejects(()=>releaseFiles(p,['bom'],['pdf'],false),/заблокирован/);
});
test('Пакет ZIP и снимок версии, Excel и PDF',async()=>{
 const p=sample();p.version=17;const r=await releaseFiles(p,['bom','parts','standard','check'],['pdf','xlsx'],false);
 const zip=await JSZip.loadAsync(await r.archive.arrayBuffer());
 const manifest=JSON.parse(await zip.file('Контроль/04_Контроль/manifest.json').async('string'));
 assert.equal(manifest.modelVersion,17);assert.equal(manifest.documents.length,7);
 for(const doc of manifest.documents){const bytes=await zip.file('Контроль/'+doc.path).async('uint8array');assert.equal(bytes.length,doc.size);if(doc.path.endsWith('.pdf'))assert.equal(Buffer.from(bytes.slice(0,4)).toString(),'%PDF')}
 p.definitions[0].Name='';await assert.rejects(()=>releaseFiles(p,['bom'],['pdf'],true),/заблокирован/);p.settings.strict=false;
 assert.equal((await releaseFiles(p,['bom'],['xlsx'],false)).status,'Черновик');
});
test('Ограничения путей, ZIP и повторный импорт дерева',async()=>{
 const z=new JSZip();z.file('проект/спецификация.json',JSON.stringify(example));let data=await z.generateAsync({type:'uint8array'});
 const pack=await unpack([new File([data],'сборка.zip')]);assert.equal(pack.files[0].path,'проект/спецификация.json');assert.equal(parseModel(JSON.parse(await pack.files[0].blob.text())).occurrences.length,4);
 assert.throws(()=>safePath('../draft.pdf'));assert.throws(()=>safePath('C:/drawing.pdf'));assert.throws(()=>zipGuard(new Uint8Array(23)));
});
