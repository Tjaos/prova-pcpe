import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalize } from "./question-parser-utils.mjs";

const staging = path.resolve(process.argv[2] ?? ".import-staging");
const source = JSON.parse(
  await readFile(path.join(staging, "editalpcpe2026.json"), "utf8"),
);
const pages = source.pages.filter((page) => page.pageNumber >= 80 && page.pageNumber <= 90);
const fullText = pages.map((page) => page.text).join("\n");
const pageStarts = [];
let currentOffset = 0;
for (const page of pages) {
  pageStarts.push({ pageNumber: page.pageNumber, offset: currentOffset });
  currentOffset += page.text.length + 1;
}

const rolePattern =
  /22\s*\.?\s*2\s*\.?\s*(3|4|5)\s*CARGO\s*(1|2|3)\s*:\s*(AGENTE DE POL[IÍ]CIA|DELEGADO DE POL[IÍ]CIA|ESCRIV[AÃ]O DE POL[IÍ]CIA)/g;
const roleMarkers = [...fullText.matchAll(rolePattern)];
const roleNames = {
  "AGENTE DE POLÍCIA": "agente",
  "DELEGADO DE POLÍCIA": "delegado",
  "ESCRIVÃO DE POLÍCIA": "escrivao",
};
const subjects = [
  ["LEGISLAÇÃO ESTADUAL", "legislacao-estadual"],
  ["DIREITO CONSTITUCIONAL", "direito-constitucional"],
  ["DIREITO ADMINISTRATIVO", "direito-administrativo"],
  ["DIREITO PENAL", "direito-penal"],
  ["DIREITO PROCESSUAL PENAL", "direito-processual-penal"],
  [
    "LEGISLAÇÃO PENAL (?:E PROCESSUAL PENAL )?EXTRAVAGANTE",
    "legislacao-penal-extravagante",
  ],
  ["MEDICINA LEGAL", "medicina-legal"],
  ["CRIMINOLOGIA", "criminologia"],
  ["DIREITO CIVIL E EMPRESARIAL", "direito-civil-e-empresarial"],
  ["DIREITOS HUMANOS", "direitos-humanos"],
  ["DIREITO TRIBUTÁRIO", "direito-tributario"],
  ["DIREITO AMBIENTAL", "direito-ambiental"],
  ["L\\s*ÍNGUA PORTUGUESA", "lingua-portuguesa"],
  ["INFORMÁTICA", "informatica"],
  ["RACIOCÍNIO LÓGICO", "raciocinio-logico"],
  ["CONTABILIDADE GERAL", "contabilidade-geral"],
  ["ESTATÍSTICA", "estatistica"],
  ["ARQUIVOLOGIA", "arquivologia"],
];

if (roleMarkers.length !== 3) {
  throw new Error(`Esperados 3 cargos no edital; encontrados ${roleMarkers.length}.`);
}

const curriculum = [];
for (let index = 0; index < roleMarkers.length; index += 1) {
  const marker = roleMarkers[index];
  const roleKey = normalize(marker[3]).replace(/\s+de policia$/, "");
  const role = roleNames[marker[3].replace(/\s+/g, " ").trim()] ?? roleKey;
  const roleEnd = roleMarkers[index + 1]?.index ?? fullText.length;
  let segment = fullText.slice(marker.index, roleEnd);
  const updatesIndex = segment.search(/ATUALIDADES\s*\(/);
  if (updatesIndex >= 0) segment = segment.slice(0, updatesIndex);

  const subjectPattern = new RegExp(
    `(?:NOÇÕES DE )?(${subjects.map(([name]) => name).join("|")})\\s*:`,
    "g",
  );
  const matches = [...segment.matchAll(subjectPattern)];
  const sectionMarkers = [
    ...segment.matchAll(
      /22\s*\.?\s*2\s*\.?\s*[35]\s*\.?\s*2\s*CONHECIMENTOS ESPEC[IÍ]FICOS/g,
    ),
  ];
  for (let subjectIndex = 0; subjectIndex < matches.length; subjectIndex += 1) {
    const heading = matches[subjectIndex];
    const subjectName = heading[1].replace(/\s+/g, " ").trim();
    const slug = subjects.find(([pattern]) =>
      new RegExp(`^${pattern}$`).test(subjectName),
    )?.[1];
    if (!slug) continue;

    const contentStart = heading.index + heading[0].length;
    const nextSubjectStart = matches[subjectIndex + 1]?.index ?? segment.length;
    const nextSectionStart =
      sectionMarkers.find((section) => section.index > contentStart)?.index ??
      segment.length;
    const contentEnd = Math.min(nextSubjectStart, nextSectionStart);
    const syllabusText = segment
      .slice(contentStart, contentEnd)
      .replace(/^\s+|\s+$/g, "")
      .replace(/\s+/g, " ");
    if (!syllabusText) continue;

    const globalOffset = marker.index + contentStart;
    const sourcePage =
      pageStarts
        .slice()
        .reverse()
        .find((page) => page.offset <= globalOffset)?.pageNumber ?? null;
    curriculum.push({
      role,
      subjectSlug: slug,
      subjectName:
        subjectName.charAt(0) + subjectName.slice(1).toLowerCase(),
      syllabusText,
      sourcePage,
    });
  }
}

const expectedSubjectCounts = { agente: 10, delegado: 12, escrivao: 10 };
for (const [role, expectedCount] of Object.entries(expectedSubjectCounts)) {
  const actualCount = curriculum.filter((item) => item.role === role).length;
  if (actualCount !== expectedCount) {
    throw new Error(
      `Programa incompleto para ${role}: esperado ${expectedCount}, encontrado ${actualCount}.`,
    );
  }
}

const result = {
  sourceName: "Edital PCPE 2026",
  sourceUrl: "https://www.cebraspe.org.br/concursos/pc_pe_26",
  sourceFilename: source.filename,
  sourceSha256: source.sha256,
  curriculum,
};
await writeFile(
  path.join(staging, "parsed-syllabus.json"),
  `${JSON.stringify(result, null, 2)}\n`,
  "utf8",
);
console.log(
  JSON.stringify(
    curriculum.reduce((summary, item) => {
      summary[item.role] ??= [];
      summary[item.role].push(item.subjectSlug);
      return summary;
    }, {}),
    null,
    2,
  ),
);
console.log(`Parsed ${curriculum.length} role/subject syllabus sections.`);
