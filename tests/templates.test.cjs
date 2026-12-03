/* Run with Node 20+, Python 3 and optionally Poppler. No npm install required. */
const assert = require("node:assert/strict");
const {execFileSync,spawnSync} = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
globalThis.JSZip = require("../dist/vendor/jszip.min.js");
require("../dist/vendor/specauto-font.js");
require("../dist/templates.js");

// Node has no DOMParser. Use a genuine XML parser (Python's stdlib ElementTree)
// and expose the handful of DOM methods used by the browser XLSX reader.
const parseXml = [
  "import xml.etree.ElementTree as ET,json,sys",
  "def encode(e):",
  " return [e.tag, e.attrib, e.text or '', [(encode(c),c.tail or '') for c in e]]",
  "print(json.dumps(encode(ET.parse(sys.stdin).getroot())))"
].join("\n");
class XmlNode {
  constructor(node, parent=null) {
    const [tag,attrs,text,children] = node;
    this.localName=tag.split("}").pop(); this.parentElement=parent; this.attrs=attrs; this.content=text;
    this.children=children.map(([child,tail])=>[new XmlNode(child,this),tail]);
  }
  get textContent() { return this.content+this.children.map(([n,t])=>n.textContent+t).join(""); }
  getAttribute(key) { return this.attrs[key] ?? null; }
  getAttributeNS(ns,key) { return this.getAttribute("{"+ns+"}"+key); }
  getElementsByTagNameNS(ns,key) {
    return this.children.flatMap(([n])=>[...(n.localName===key?[n]:[]),...n.getElementsByTagNameNS(ns,key)]);
  }
}
globalThis.DOMParser=class {
  parseFromString(xml) {
    const root = JSON.parse(execFileSync(process.env.PYTHON || "python3",["-c",parseXml],{input:xml,encoding:"utf8",maxBuffer:32e6}));
    return new XmlNode(["#document",{},"",[[root,""]]]);
  }
};

(async()=>{
  const directory = process.env.SPECAUTO_TEST_OUTPUT || fs.mkdtempSync(path.join(os.tmpdir(),"specauto-docs-"));
  try {
    const meta={project:"Редуктор испытательный",company:"Бюро механики",designation:"РЧ–063",developer:"Иванов И. И.",revision:"А",draft:true,version:4,date:"24.11.2026",paper:"A4",orientation:"portrait"};
    const headers=["Позиция","Обозначение","Наименование","Кол-во","Примечание"];
    const rows=Array.from({length:110},(_,i)=>[i+1,"РЧ-063."+i,"Дистанционная втулка натяжного устройства "+i,i+1,"Сталь 45"]);
    rows[87][2]="Длинный текст "+"многострочная позиция ".repeat(210);
    const spec={title:"Спецификация",headers,rows,meta};
    const pdf=await TemplateEngine.pdf(spec),sheet=await TemplateEngine.xlsx([spec,{...spec,title:"Детали",rows:rows.slice(1,3)}]);
    const pdfPath=path.join(directory,"sample.pdf"),xlsxPath=path.join(directory,"sample.xlsx");
    fs.writeFileSync(pdfPath,pdf);fs.writeFileSync(xlsxPath,sheet);
    assert.equal(Buffer.from(pdf.subarray(0,4)).toString(),"%PDF");
    assert.ok(Buffer.from(pdf).includes(Buffer.from("/ToUnicode")));
    const book=await TemplateEngine.readXlsx(sheet);
    assert.equal(book.length,2);assert.deepEqual(book[0].rows,[headers,...rows]);assert.equal(book[1].name,"Детали");
    const zipped=await JSZip.loadAsync(sheet);
    assert.ok(zipped.file("xl/tables/table1.xml"));assert.ok(zipped.file("xl/styles.xml"));
    const exportedSheet=await zipped.file("xl/worksheets/sheet1.xml").async("string");
    assert.match(exportedSheet,/ЧЕРНОВИК/);
    const external=fs.readFileSync(path.join(__dirname,"../examples/three-supports.xlsx"));
    const imported=await TemplateEngine.readXlsx(external);
    assert.ok(imported.length&&imported[0].rows.length>1);
    const zip=await JSZip.loadAsync(external);zip.file("xl/workbook.xml","<!DOCTYPE a []><a/>");
    await assert.rejects(()=>zip.generateAsync({type:"uint8array"}).then(b=>TemplateEngine.readXlsx(b)),/DTD/);
    const result=spawnSync("pdftotext",["-layout",pdfPath,"-"],{encoding:"utf8"});
    if (!result.error) {
      assert.equal(result.status,0);
      const pages=result.stdout.split("\f").filter(s=>s.trim());
      assert.ok(pages.length>=3);
      pages.forEach((page,i)=>{
        assert.match(page,/Спецификация/);assert.match(page,/Позиция/);assert.match(page,/ЧЕРНОВИК/);
        assert.match(page,new RegExp("Лист "+(i+1)+" из "+pages.length)); 
      });
      assert.match(pages.join(" "),/Дистанционная втулка/);
      assert.ok(!pages.join("").includes("\uFFFD"));
    }
    console.log("OK: external XLSX import, typed workbook round trip, PDF Unicode and paging, DTD rejection.");
  } finally {
    if (!process.env.SPECAUTO_TEST_OUTPUT) fs.rmSync(directory,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
