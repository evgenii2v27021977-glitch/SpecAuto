/* SpecAuto document rendering. Public interface at the end of this file. */
(() => {
  "use strict";
  const enc = new TextEncoder();
  const asText = value => value == null ? "" : String(value);
  const hex4 = n => n.toString(16).padStart(4, "0");
  const num = n => Number(n.toFixed(2)).toString();
  const metric = (font, char) => font.cmap[char.codePointAt(0)] || font.cmap[0x25a1] || font.cmap[63];
  const severity = value => value ? "ЧЕРНОВИК" : "";
  const issueStamp = meta => [
    severity(meta.draft), meta.project, meta.designation, meta.configuration, meta.revision && ("Рев. " + meta.revision),
    meta.version != null && ("Версия " + meta.version), meta.date
  ].filter(Boolean).join("   /   ");
  const signatories = m => [m.company, m.developer && ("Разработал " + m.developer),
    m.reviewer && ("Проверил " + m.reviewer)].filter(Boolean).join("   ·   ");

  function wrap(value, maxWidth, fontSize, font) {
    const lines = [];
    const width = char => metric(font, char)[1] * fontSize / 1000;
    for (const paragraph of asText(value).replace(/\r\n?/g, "\n").split("\n")) {
      let line = "", length = 0;
      for (const word of paragraph.trim().split(/\s+/)) {
        if (!word) continue;
        let wordLen = 0;
        for (const c of word) wordLen += width(c);
        if (line && length + width(" ") + wordLen > maxWidth) {
          lines.push(line); line = ""; length = 0;
        }
        if (line) { line += " "; length += width(" "); }
        for (const c of word) {
          const advance = width(c);
          if (line && length + advance > maxWidth) { lines.push(line); line = ""; length = 0; }
          line += c; length += advance;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function columnWidths(headers, rows, total) {
    const small = /^(формат|зона|поз\.?|позиция|количество|кол-во|масса|ед\.|ревизия|листы|листов|№)/i;
    const weights = headers.map((h, i) => {
      const lengths = rows.slice(0, 160).map(row => asText(row[i]).length).sort((a, b) => a-b);
      const typical = lengths[Math.floor(lengths.length * .80)] || 0;
      return small.test(h) ? Math.min(13,Math.max(7,asText(h).length+1,typical+1)) :
        Math.min(48, Math.max(12,asText(h).length + 2,typical + 2));
    });
    const sum = weights.reduce((a,b)=>a+b,0);
    return weights.map(weight => total * weight / sum);
  }

  class PdfObjects {
    constructor() { this.objects = [null]; }
    reserve() { return this.objects.push(null) - 1; }
    put(value) { const id = this.reserve(); this.objects[id] = value; return id; }
    stream(bytes, attr="") {
      const data = typeof bytes === "string" ? enc.encode(bytes) : bytes;
      return this.put([enc.encode("<< /Length " + data.length + " " + attr + " >>\nstream\n"),data,enc.encode("\nendstream")]);
    }
    finish(catalog) {
      const pieces = [], offsets = [0];
      let size = 0;
      const add = value => {
        const bytes = typeof value === "string" ? enc.encode(value) : value;
        pieces.push(bytes); size += bytes.length;
      };
      add("%PDF-1.7\n"); add(Uint8Array.of(37, 196, 215, 229, 223, 10));
      for (let i=1;i<this.objects.length;i++) {
        offsets.push(size); add(i+" 0 obj\n"); const obj=this.objects[i];
        if (Array.isArray(obj)) obj.forEach(add); else add(obj);
        add("\nendobj\n");
      }
      const xref = size;
      add("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
      offsets.slice(1).forEach(offset => add(String(offset).padStart(10,"0")+" 00000 n \n"));
      add("trailer\n<< /Size "+offsets.length+" /Root "+catalog+" 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
      const out = new Uint8Array(size); let offset=0;
      for (const p of pieces) {out.set(p,offset); offset+=p.length;}
      return out;
    }
  }

  async function pdf({title, headers, rows, meta = {}}) {
    if (!Array.isArray(headers) || !headers.length) throw new Error("В документе нет столбцов.");
    const font = globalThis.SpecAutoFont;
    if (!font) throw new Error("Не загружен шрифт документов.");
    const [short,long] = meta.paper === "A3" ? [841.89,1190.55] : [595.28,841.89];
    const [pageWidth,pageHeight] = meta.orientation === "landscape" ? [long,short] : [short,long];
    const margin = 28, tableWidth = pageWidth - 2*margin, bottom = pageHeight - 42;
    const widths = columnWidths(headers,rows,tableWidth);
    const f = Math.min(9.5, Math.max(6.2, 12 - headers.length*.33)), lineHeight=f*1.34;
    const allChars = new Map(), glyphs=[0], advances=[0], pageStreams=[];
    let commands, y;
    function encoded(value) {
      let encodedText = "";
      for (const c of value) {
        if (!allChars.has(c)) {
          const [gid,w] = metric(font,c);
          if (allChars.size >= 65534) throw new Error("Слишком много различных символов в документе.");
          allChars.set(c,glyphs.length); glyphs.push(gid); advances.push(w);
        }
        encodedText += hex4(allChars.get(c));
      }
      return encodedText;
    }
    const print = (x,top,size,value,color="0.09 0.15 0.23") =>
      commands.push("BT /F "+num(size)+" Tf "+color+" rg 1 0 0 1 "+num(x)+" "+num(pageHeight-top)+" Tm <"+encoded(value)+"> Tj ET");
    function rect(x,top,width,height,color) {
      commands.push(color+" rg "+[x,pageHeight-top-height,width,height].map(num).join(" ")+" re f");
    }
    function rule(x,end,top) {
      commands.push("0.76 0.80 0.84 RG 0.45 w "+num(x)+" "+num(pageHeight-top)+" m "+num(end)+" "+num(pageHeight-top)+" l S");
    }
    const headerLines=headers.map((h,i)=>wrap(h,widths[i]-6,f,font));
    function newPage() {
      commands=[]; pageStreams.push(commands); y=margin;
      rect(margin,y,25,3,"0.1 0.34 0.68"); y+=23;
      for (const line of wrap(title,tableWidth,16,font).slice(0,3)) {print(margin,y,16,line);y+=19;}
      for (const v of [issueStamp(meta),signatories(meta)]) if (v) {
        for (const line of wrap(v,tableWidth,8,font).slice(0,4)) {print(margin,y,8,line,"0.25 0.32 0.41");y+=11;}
      }
      y+=2;
      const headerH=8+Math.max(...headerLines.map(a=>a.length))*lineHeight;
      rect(margin,y,tableWidth,headerH,"0.12 0.21 0.32");let x=margin;
      headerLines.forEach((lines,i)=>{
        lines.forEach((line,j)=>print(x+3,y+f+3+j*lineHeight,f,line,"1 1 1"));
        x+=widths[i];
      }); y+=headerH;
    }
    newPage();
    rows.forEach((row,rowIndex)=>{
      const cells=headers.map((_,i)=>wrap(row[i],Math.max(1,widths[i]-6),f,font));
      const nLines=Math.max(...cells.map(cell=>cell.length));
      let remaining=nLines, start=0;
      while(remaining>0) {
        let available=Math.floor((bottom-y-7)/lineHeight);
        if (available<1) {newPage();available=Math.floor((bottom-y-7)/lineHeight);}
        if (available<1) throw new Error("Параметры страницы оставляют слишком мало места для таблицы.");
        const take=Math.min(remaining,available), height=take*lineHeight+7;
        if (rowIndex%2) rect(margin,y,tableWidth,height,"0.958 0.970 0.983");
        let x=margin;
        cells.forEach((cell,i)=>{
          cell.slice(start,start+take).forEach((line,j)=>print(x+3,y+f+3+j*lineHeight,f,line));
          x+=widths[i];
        });
        y+=height;rule(margin,pageWidth-margin,y);start+=take;remaining-=take;
        if (remaining) newPage();
      }
    });
    pageStreams.forEach((stream,i)=>{
      commands=stream;rule(margin,pageWidth-margin,pageHeight-31);
      print(margin,pageHeight-17,8,meta.draft?"SpecAuto   ·   Черновой выпуск":"SpecAuto");
      print(pageWidth-margin-78,pageHeight-17,8,"Лист "+(i+1)+" из "+pageStreams.length);
    });
    const objects=new PdfObjects(),pagesId=objects.reserve();
    const binary=Uint8Array.from(atob(font.compressed),c=>c.charCodeAt(0));
    const file=objects.stream(binary,"/Filter /FlateDecode /Length1 "+font.rawLength);
    const descriptor=objects.put("<< /Type /FontDescriptor /FontName /"+font.name+" /Flags 32 /FontBBox ["+font.bbox.join(" ")+"] /ItalicAngle 0 /Ascent "+font.asc+" /Descent "+font.desc+" /CapHeight "+font.cap+" /StemV 80 /FontFile2 "+file+" 0 R >>");
    const mapping=new Uint8Array(glyphs.length*2);
    glyphs.forEach((g,i)=>{mapping[2*i]=g>>8;mapping[2*i+1]=g&255;});
    const cmapId=objects.stream(mapping);
    const cid=objects.put("<< /Type /Font /Subtype /CIDFontType2 /BaseFont /"+font.name+" /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor "+descriptor+" 0 R /W [0 ["+advances.join(" ")+"]] /CIDToGIDMap "+cmapId+" 0 R >>");
    let unicode="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /SpecAutoUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n";
    const chars=Array.from(allChars.entries());
    for (let i=0;i<chars.length;i+=100) {
      const batch=chars.slice(i,i+100);
      unicode+=batch.length+" beginbfchar\n";
      for(const [char,cid] of batch) unicode+="<"+hex4(cid)+"> <"+char.split("").map(c=>hex4(c.charCodeAt(0))).join("")+">\n";
      unicode+="endbfchar\n";
    }
    unicode+="endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
    const toUnicode=objects.stream(unicode);
    const face=objects.put("<< /Type /Font /Subtype /Type0 /BaseFont /"+font.name+" /Encoding /Identity-H /DescendantFonts ["+cid+" 0 R] /ToUnicode "+toUnicode+" 0 R >>");
    const pages=pageStreams.map(stream=>{
      const contents=objects.stream(stream.join("\n"));
      return objects.put("<< /Type /Page /Parent "+pagesId+" 0 R /MediaBox [0 0 "+pageWidth+" "+pageHeight+"] /Resources << /Font << /F "+face+" 0 R >> >> /Contents "+contents+" 0 R >>");
    });
    objects.objects[pagesId]="<< /Type /Pages /Count "+pages.length+" /Kids ["+pages.map(id=>id+" 0 R").join(" ")+"] >>";
    return objects.finish(objects.put("<< /Type /Catalog /Pages "+pagesId+" 0 R >>"));
  }
  const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const pkg="http://schemas.openxmlformats.org/package/2006/relationships";
  const ct="http://schemas.openxmlformats.org/package/2006/content-types";
  const prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const xml=value=>asText(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,"")
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
  function letter(i) {
    let s=""; for (i++;i>0;i=Math.floor((i-1)/26)) s=String.fromCharCode(65+(i-1)%26)+s;
    return s;
  }
  function colIndex(s) {
    let c=0; for (const ch of s) c=c*26+ch.charCodeAt(0)-64;
    return c-1;
  }
  function uniqueName(base, seen, max) {
    const raw=base.slice(0,max); let name=raw,n=1;
    while(seen.has(name.toLocaleLowerCase())) {
      const suffix=" ("+(++n)+")";name=raw.slice(0,max-suffix.length)+suffix;
    }
    seen.add(name.toLocaleLowerCase());return name;
  }
  function cell(ref,value,style) {
    const tag='<c r="'+ref+'" s="'+style+'"';
    if (typeof value==="number" && Number.isFinite(value)) return tag+'><v>'+value+'</v></c>';
    const str=asText(value);
    if (str.length>32767) throw new Error("Текст в ячейке "+ref+" превышает предел Excel (32 767 символов).");
    return tag+' t="inlineStr"><is><t xml:space="preserve">'+xml(str)+'</t></is></c>';
  }
  function relationships(items) {
    return prolog+'<Relationships xmlns="'+pkg+'">'+items.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+rel+'/'+type+'" Target="'+xml(target)+'"/>').join("")+'</Relationships>';
  }
  const styles=prolog+'<styleSheet xmlns="'+ns+'"><fonts count="4">'+
    '<font><sz val="10"/><color rgb="FF182D47"/><name val="Calibri"/></font>'+
    '<font><b/><sz val="16"/><color rgb="FF173454"/><name val="Calibri"/></font>'+
    '<font><i/><sz val="10"/><color rgb="FF425876"/><name val="Calibri"/></font>'+
    '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'+
    '</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
    '<fill><patternFill patternType="solid"><fgColor rgb="FF253F5F"/><bgColor indexed="64"/></patternFill></fill>'+
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/><bgColor indexed="64"/></patternFill></fill>'+
    '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
    '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+
    [[1,0],[2,0],[3,2],[0,0],[0,3]].map(([font,fill])=>'<xf numFmtId="0" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>').join("")+
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'+
    '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>';

  async function xlsx(sheets) {
    if (!Array.isArray(sheets) || !sheets.length) throw new Error("Не выбраны листы книги.");
    const zip=new JSZip(), names=new Set(), tabs=[], workbookRels=[["styles","styles","styles.xml"]], overrides=[];
    const override=(p,type)=>overrides.push('<Override PartName="/'+p+'" ContentType="application/vnd.openxmlformats-officedocument.'+type+'"/>');
    zip.file("xl/styles.xml",styles);override("xl/styles.xml","spreadsheetml.styles+xml");
    sheets.forEach(({title,headers,rows,meta={}},index)=>{
      if (!headers?.length || headers.length>16384 || rows.length>1048572) throw new Error("Размер листа выходит за пределы Excel.");
      const id=index+1;
      const name=uniqueName(asText(title).replace(/[\\/:*?\[\]]/g," ").trim().replace(/^'+|'+$/g,"")||"Лист",names,31);
      const headerNames=new Set();
      const labels=headers.map((s,i)=>uniqueName(asText(s)||"Столбец "+(i+1),headerNames,255));
      const widths=headers.map((h,j)=>{
        let max=asText(h).length+3;
        for(const r of rows.slice(0,256)) max=Math.max(max,asText(r[j]).length+2);
        return Math.min(52,Math.max(10,max));
      });
      const before=[title,issueStamp(meta),signatories(meta)].filter((s,i)=>i===0 || s);
      const headR=before.length+1,lastR=headR+rows.length,lastCol=letter(headers.length-1);
      const range="A"+headR+":"+lastCol+lastR;
      const row=(i,data,style,height=18)=>'<row r="'+i+'" ht="'+num(height)+'" customHeight="1">'+data.map((v,j)=>cell(letter(j)+i,v,style)).join("")+'</row>';
      const tableRows=rows.map((values,i)=>{
        const lines=Math.max(1,...headers.map((_,j)=>asText(values[j]).split(/\r?\n/).reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/(widths[j]-2))),0)));
        return row(headR+i+1,headers.map((_,j)=>values[j]),i%2?5:4,Math.min(409,Math.max(18,lines*14+4)));
      });
      const merges=headers.length>1?'<mergeCells count="'+before.length+'">'+before.map((_,i)=>'<mergeCell ref="A'+(i+1)+':'+lastCol+(i+1)+'"/>').join("")+'</mergeCells>':"";
      const sheet=prolog+'<worksheet xmlns="'+ns+'" xmlns:r="'+rel+'"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="'+headR+'" topLeftCell="A'+(headR+1)+'" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+
        '<sheetFormatPr defaultRowHeight="18"/><cols>'+widths.map((w,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+
        before.map((v,i)=>row(i+1,[v],i?2:1,i?22:32)).join("")+row(headR,labels,3,26)+tableRows.join("")+'</sheetData>'+
        (!rows.length?'<autoFilter ref="'+range+'"/>':"")+merges+
        '<pageMargins left=".4" right=".4" top=".5" bottom=".5" header=".25" footer=".25"/><pageSetup paperSize="'+(meta.paper==="A3"?8:9)+'" orientation="'+(meta.orientation==="landscape"?"landscape":"portrait")+'"/>'+
        '<headerFooter><oddFooter>&amp;LSpecAuto'+(meta.draft?" · ЧЕРНОВИК":"")+'&amp;RЛист &amp;P из &amp;N</oddFooter></headerFooter>'+
        (rows.length?'<tableParts count="1"><tablePart r:id="table1"/></tableParts>':"")+'</worksheet>';
      const path='xl/worksheets/sheet'+id+'.xml';
      zip.file(path,sheet);override(path,'spreadsheetml.worksheet+xml');
      if (rows.length) {
        const p='xl/tables/table'+id+'.xml';
        zip.file(p,prolog+'<table xmlns="'+ns+'" id="'+id+'" name="SpecAutoTable'+id+'" displayName="SpecAutoTable'+id+'" ref="'+range+'" totalsRowShown="0"><autoFilter ref="'+range+'"/><tableColumns count="'+labels.length+'">'+
          labels.map((s,j)=>'<tableColumn id="'+(j+1)+'" name="'+xml(s)+'"/>').join("")+'</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/></table>');
        zip.file('xl/worksheets/_rels/sheet'+id+'.xml.rels',relationships([['table1','table','../tables/table'+id+'.xml']]));
        override(p,'spreadsheetml.table+xml');
      }
      tabs.push('<sheet name="'+xml(name)+'" sheetId="'+id+'" r:id="s'+id+'"/>');
      workbookRels.push(['s'+id,'worksheet','worksheets/sheet'+id+'.xml']);
    });
    zip.file('xl/workbook.xml',prolog+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+tabs.join("")+'</sheets></workbook>');
    override('xl/workbook.xml','spreadsheetml.sheet.main+xml');
    zip.file('docProps/app.xml',prolog+'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>SpecAuto</Application></Properties>');
    override('docProps/app.xml','extended-properties+xml');
    zip.file('_rels/.rels',relationships([['book','officeDocument','xl/workbook.xml'],['app','extended-properties','docProps/app.xml']]));
    zip.file('xl/_rels/workbook.xml.rels',relationships(workbookRels));
    zip.file('[Content_Types].xml',prolog+'<Types xmlns="'+ct+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+overrides.join("")+'</Types>');
    return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
  }

  const elements=(parent,name)=>Array.from(parent.getElementsByTagNameNS("*",name));
  const textNodes=el=>elements(el,"t").filter(t=>!['rPh','phoneticPr'].includes(t.parentElement?.localName)).map(t=>t.textContent).join("");
  function relationBase(owner,target) {
    if (!target || /^[a-zA-Z][a-zA-Z0-9+.\-]*:/.test(target) || target.includes("\\")) throw new Error("Недопустимая ссылка XLSX.");
    const path=target.startsWith("/")?[]:owner.split("/").slice(0,-1);
    for (const segment of target.split("/")) {
      if (!segment || segment===".") continue;
      if (segment==="..") {if (!path.length) throw new Error("Недопустимый путь XLSX.");path.pop();}
      else path.push(segment);
    }
    return path.join("/");
  }
  async function readXlsx(bytes) {
    const zip=await JSZip.loadAsync(bytes),files=Object.values(zip.files);
    const cap=32*1024*1024;
    if (files.length>5000) throw new Error("В XLSX слишком много файлов.");
    let declared=0,actual=0;
    for(const file of files) {
      if (file.dir) continue;
      if (file.unsafeOriginalName && file.unsafeOriginalName!==file.name) throw new Error("Небезопасный путь в XLSX.");
      declared+=file._data?.uncompressedSize || 0;
      if (declared>64*1024*1024) throw new Error("Распакованный XLSX превышает 64 МиБ.");
    }
    async function readXml(path,required=true) {
      const file=zip.file(path);
      if (!file) {if (required) throw new Error("В XLSX отсутствует "+path); return null;}
      const parts=[];
      await new Promise((resolve,reject)=>{
        let local=0, ended=false;
        const stream=file.internalStream("uint8array");
        stream.on("data",chunk=>{
          if (ended) return;
          local+=chunk.length;actual+=chunk.length;
          if (local>cap||actual>64*1024*1024) {ended=true;stream.pause();reject(new Error("Превышен предел распаковки XLSX."));return;}
          parts.push(chunk);
        }).on("error",reject).on("end",resolve).resume();
      });
      let text=await new Blob(parts).text();
      // OOXML packages should not require any DTD.
      if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error("XML с DTD не поддерживается.");
      const doc=new DOMParser().parseFromString(text,"application/xml");
      if (elements(doc,"parsererror").length) throw new Error("Повреждён XML-файл "+path);
      return doc;
    }
    const root=await readXml("_rels/.rels"),rootRels=elements(root,"Relationship");
    const findRel=(rels,kind)=>rels.find(r=>r.getAttribute("Type")?.endsWith("/"+kind)&&r.getAttribute("TargetMode")!=="External");
    const workbookRel=findRel(rootRels,"officeDocument");
    if (!workbookRel) throw new Error("Архив не содержит книги Excel.");
    const bookPath=relationBase("",workbookRel.getAttribute("Target"));
    const book=await readXml(bookPath);
    const base=bookPath.split("/");const filename=base.pop();
    const bookRels=elements(await readXml([...base,"_rels",filename+".rels"].join("/")),"Relationship");
    const sharedRel=findRel(bookRels,"sharedStrings");
    const shared=sharedRel?elements(await readXml(relationBase(bookPath,sharedRel.getAttribute("Target"))),"si").map(textNodes):[];
    const appRel=findRel(rootRels,"extended-properties");
    const props=appRel?await readXml(relationBase("",appRel.getAttribute("Target")),false):null;
    const own=props && elements(props,"Application")[0]?.textContent==="SpecAuto";
    const out=[];
    for (const sh of elements(book,"sheet")) {
      const rid=sh.getAttributeNS(rel,"id") || sh.getAttribute("r:id");
      const sr=bookRels.find(r=>r.getAttribute("Id")===rid&&r.getAttribute("Type")?.endsWith("/worksheet")&&r.getAttribute("TargetMode")!=="External");
      if (!sr) continue;
      const path=relationBase(bookPath,sr.getAttribute("Target")),sheet=await readXml(path);
      const data=elements(sheet,"sheetData")[0]; if (!data) continue;
      // Our exports reserve title and release rows above the frozen header.
      const headerIndex=own?Number(elements(sheet,"pane")[0]?.getAttribute("ySplit")||1):1;
      const rows=[];
      for (const row of elements(data,"row")) {
        if (Number(row.getAttribute("r"))<headerIndex) continue;
        const cells=[];
        for (const c of elements(row,"c")) {
          const addr=c.getAttribute("r")?.match(/^([A-Z]+)\d+$/);
          const j=addr?colIndex(addr[1]):cells.length;
          if(j>=16384) throw new Error("Неверный адрес ячейки XLSX.");
          const type=c.getAttribute("t"),raw=elements(c,"v")[0]?.textContent??"";
          if(type==="inlineStr") cells[j]=textNodes(c);
          else if(type==="s") {
            if (shared[Number(raw)]===undefined) throw new Error("Неверная ссылка на строку XLSX.");
            cells[j]=shared[Number(raw)];
          }
          else if(type==="b") cells[j]=raw==="1";
          else if((type==="n"||!type)&&raw!==""&&Number.isFinite(Number(raw))) cells[j]=Number(raw);
          else cells[j]=raw;
        }
        if(cells.some(v=>v!==""&&v!=null)) rows.push(cells);
      }
      out.push({name:sh.getAttribute("name"),rows});
    }
    if(!out.length) throw new Error("В книге нет листов с таблицами.");
    return out;
  }
  globalThis.TemplateEngine=Object.freeze({pdf,xlsx,readXlsx});
})();
