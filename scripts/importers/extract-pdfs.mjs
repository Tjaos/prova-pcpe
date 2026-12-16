import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const inputDirectory = path.resolve(process.argv[2] ?? "public/provas");
const outputDirectory = path.resolve(process.argv[3] ?? ".import-staging");
const files = (await readdir(inputDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".pdf"))
  .map((entry) => entry.name)
  .sort();

if (files.length === 0) {
  throw new Error(`Nenhum PDF encontrado em ${inputDirectory}`);
}

await mkdir(outputDirectory, { recursive: true });
const seenHashes = new Map();
const manifest = [];

for (const filename of files) {
  const filePath = path.join(inputDirectory, filename);
  const buffer = await readFile(filePath);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  if (seenHashes.has(sha256)) {
    manifest.push({
      filename,
      sha256,
      duplicateOf: seenHashes.get(sha256),
      status: "skipped_duplicate",
    });
    console.log(`Duplicado ignorado: ${filename} = ${seenHashes.get(sha256)}`);
    continue;
  }
  seenHashes.set(sha256, filename);

  const document = await getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    isEvalSupported: false,
  }).promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const lines = [];
    let currentLine = "";
    let currentY = null;
    let previousRight = null;
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] * 10) / 10;
      if (currentY !== null && Math.abs(y - currentY) > 1.2) {
        lines.push(currentLine);
        currentLine = "";
        previousRight = null;
      }
      const gap = previousRight === null ? 0 : item.transform[4] - previousRight;
      if (
        currentLine &&
        !/\s$/.test(currentLine) &&
        !/^\s/.test(item.str) &&
        gap > 1.5
      ) {
        currentLine += " ";
      }
      currentLine += item.str;
      previousRight = item.transform[4] + item.width;
      currentY = y;
      if (item.hasEOL) {
        lines.push(currentLine);
        currentLine = "";
        currentY = null;
        previousRight = null;
      }
    }
    if (currentLine) lines.push(currentLine);
    const text = lines
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .filter(Boolean)
      .join("\n");
    pages.push({ pageNumber, text });
  }

  const metadata = await document.getMetadata();
  const safeName = filename.replace(/\.pdf$/i, "").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const outputPath = path.join(outputDirectory, `${safeName}.json`);
  const extracted = {
    filename,
    sha256,
    pageCount: document.numPages,
    title: metadata.info?.Title ?? null,
    author: metadata.info?.Author ?? null,
    pages,
  };
  await writeFile(outputPath, `${JSON.stringify(extracted, null, 2)}\n`, "utf8");
  manifest.push({
    filename,
    sha256,
    pageCount: document.numPages,
    title: extracted.title,
    author: extracted.author,
    extractedTo: path.relative(process.cwd(), outputPath),
    status: "extracted",
  });
  console.log(`Extraído: ${filename} (${document.numPages} páginas)`);
}

await writeFile(
  path.join(outputDirectory, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);
console.log(`Manifesto salvo em ${path.join(outputDirectory, "manifest.json")}`);
