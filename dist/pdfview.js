'use strict';
let pdfModule;
async function loadPdfModule() {
  if (!pdfModule) {
    pdfModule = (async () => {
      const lib = await import(new URL(assetUrl('vendor/pdf.min.mjs'), document.baseURI).href);
      if (globalThis.SpecAutoAssets) {
        globalThis.pdfjsWorker = await import(assetUrl('vendor/pdf.worker.min.mjs'));
      } else {
        lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
      }
      return lib;
    })().catch(error => { pdfModule = null; throw error; });
  }
  return pdfModule;
}
async function readPdf(blob) {
  const lib = await loadPdfModule();
  return lib.getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
    isEvalSupported: false,
    useWasm: false,
    useSystemFonts: true,
    stopAtErrors: true
  }).promise;
}
async function inspectDrawing(file) {
  try {
    const doc = await readPdf(file.blob);
    file.sheets = doc.numPages;
    file.failed = false;
    await doc.destroy();
  } catch {
    file.failed = true;
  }
}
let pdfSession;
async function paintPage(index) {
  const view = pdfSession;
  if (!view || index < 1 || index > view.doc.numPages) return;
  const sheet = await view.doc.getPage(index);
  const base = sheet.getViewport({scale:1});
  const viewport = sheet.getViewport({scale:Math.min(2, 1500/base.width, 2000/base.height)});
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await sheet.render({canvas,viewport}).promise;
  if (view !== pdfSession || !$('#pdfcanvas')) return;
  $('#pdfcanvas').replaceChildren(canvas);
  view.index = index;
  $('#pagenum').textContent = 'Лист '+index+' из '+view.doc.numPages;
  $('#modal [data-act="prevpage"]').disabled = index === 1;
  $('#modal [data-act="nextpage"]').disabled = index === view.doc.numPages;
}
async function showPdf(blob,title) {
  const file = new Blob([blob], {type:'application/pdf'});
  const doc = await readPdf(file);
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  pdfSession = {doc,index:1};
  dialog(title,'<div class="pdfnav">'+icon('prevpage','Предыдущий лист','chevron-left')+'<span id="pagenum"></span>'+icon('nextpage','Следующий лист','chevron-right')+'</div><div id="pdfcanvas"></div>',
    '<a class="btn" download="'+esc(safeName(title))+'.pdf" href="'+previewUrl+'">'+ic('download')+'Скачать PDF</a>');
  $('#modal').style.width='min(990px,96vw)';
  await paintPage(1);
}
