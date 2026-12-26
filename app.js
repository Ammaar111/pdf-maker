/* PDF Page Picker — all PDF processing occurs locally in your browser. */
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const fileInput = document.querySelector("#pdfFile");
const fileInfo = document.querySelector("#fileInfo");
const tools = document.querySelector("#tools");
const pagesContainer = document.querySelector("#pages");
const statusEl = document.querySelector("#status");
const selectedCount = document.querySelector("#selectedCount");
const exportBtn = document.querySelector("#exportBtn");
const rangeInput = document.querySelector("#pageRange");
let sourceBytes = null;
let pdfDocument = null;
let selected = new Set();
let busy = false;

function setStatus(message) { statusEl.textContent = message; }
function updateSelectionUI() {
  selectedCount.textContent = `${selected.size} of ${pdfDocument?.numPages || 0} selected`;
  exportBtn.disabled = selected.size === 0 || busy;
  pagesContainer.querySelectorAll(".page").forEach(tile => {
    const pageNumber = Number(tile.dataset.page);
    const isSelected = selected.has(pageNumber);
    tile.classList.toggle("selected", isSelected);
    tile.querySelector(".check").textContent = isSelected ? "✓" : "";
    tile.setAttribute("aria-pressed", String(isSelected));
  });
}
function setPages(numbers) {
  selected = new Set(numbers.filter(n => Number.isInteger(n) && n >= 1 && n <= pdfDocument.numPages));
  updateSelectionUI();
}
function parseRange(text) {
  const output = new Set();
  if (!text.trim()) throw new Error("Enter a page range, such as 1-3, 5, 8-10.");
  for (const part of text.split(",")) {
    const token = part.trim();
    if (!token) continue;
    const match = token.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) throw new Error(`Invalid range: “${token}”. Use numbers like 2-4, 7.`);
    const start = Number(match[1]), end = Number(match[2] || match[1]);
    if (start < 1 || end < start || end > pdfDocument.numPages)
      throw new Error(`Range ${token} is outside pages 1-${pdfDocument.numPages}.`);
    for (let n = start; n <= end; n++) output.add(n);
  }
  return [...output];
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  busy = true; setStatus("Opening PDF…"); pagesContainer.replaceChildren();
  tools.hidden = true; exportBtn.disabled = true;
  try {
    sourceBytes = await file.arrayBuffer();
    pdfDocument = await pdfjsLib.getDocument({data: sourceBytes.slice(0)}).promise;
    selected = new Set(Array.from({length: pdfDocument.numPages}, (_, i) => i + 1));
    fileInfo.hidden = false;
    fileInfo.textContent = `${file.name} · ${pdfDocument.numPages} pages · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
    tools.hidden = false;
    setStatus(`Rendering ${pdfDocument.numPages} page previews…`);
    for (let n = 1; n <= pdfDocument.numPages; n++) {
      const page = await pdfDocument.getPage(n);
      const viewport = page.getViewport({scale: 0.55});
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", {alpha: false});
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({canvasContext: context, viewport}).promise;

      const tile = document.createElement("button");
      tile.type = "button"; tile.className = "page selected"; tile.dataset.page = n;
      tile.setAttribute("aria-label", `Toggle page ${n}`); tile.setAttribute("aria-pressed", "true");
      const number = document.createElement("div"); number.className = "number";
      const label = document.createElement("span"); label.textContent = `Page ${n}`;
      const check = document.createElement("span"); check.className = "check"; check.textContent = "✓";
      number.append(label, check); tile.append(canvas, number);
      tile.addEventListener("click", () => {
        selected.has(n) ? selected.delete(n) : selected.add(n);
        updateSelectionUI();
      });
      pagesContainer.append(tile);
    }
    updateSelectionUI();
    setStatus("Ready. Tap page tiles to choose which pages to export.");
  } catch (error) {
    setStatus(`Could not open this PDF: ${error.message}`);
    fileInfo.hidden = true; tools.hidden = true;
  } finally { busy = false; updateSelectionUI(); }
});

document.querySelector("#applyRange").addEventListener("click", () => {
  if (!pdfDocument) return;
  try { setPages(parseRange(rangeInput.value)); setStatus("Page range selected."); }
  catch (error) { setStatus(error.message); }
});
document.querySelector("#selectAll").addEventListener("click", () => setPages(Array.from({length: pdfDocument.numPages}, (_, i) => i + 1)));
document.querySelector("#selectNone").addEventListener("click", () => setPages([]));

exportBtn.addEventListener("click", async () => {
  if (!sourceBytes || selected.size === 0 || busy) return;
  busy = true; exportBtn.disabled = true; setStatus("Creating your PDF…");
  try {
    const {PDFDocument} = PDFLib;
    const original = await PDFDocument.load(sourceBytes);
    const output = await PDFDocument.create();
    const indices = [...selected].sort((a,b) => a-b).map(n => n - 1);
    const copiedPages = await output.copyPages(original, indices);
    copiedPages.forEach(page => output.addPage(page));
    const bytes = await output.save();
    const blob = new Blob([bytes], {type: "application/pdf"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "selected-pages.pdf";
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setStatus(`Exported ${selected.size} page(s). Check your browser’s downloads/files.`);
  } catch (error) {
    setStatus(`Export failed: ${error.message}`);
  } finally { busy = false; updateSelectionUI(); }
});
