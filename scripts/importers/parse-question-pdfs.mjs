import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  containsUnmappedGlyphs,
  normalize,
  parseOptions,
  parseRationales,
} from "./question-parser-utils.mjs";

const staging = path.resolve(process.argv[2] ?? ".import-staging");
const manifest = JSON.parse(await readFile(path.join(staging, "manifest.json"), "utf8"));
const importSources = manifest.filter(
  (source) =>
    source.status === "extracted" &&
    source.filename.startsWith("MATRIZ_") &&
    source.extractedTo,
);

function classifyAgentQuestion(questionNumber, text) {
  if (questionNumber >= 21 && questionNumber <= 30) return "lingua-portuguesa";
  if (questionNumber >= 31 && questionNumber <= 40) return "informatica";
  if (questionNumber >= 41 && questionNumber <= 45) return "raciocinio-logico";
  if (questionNumber >= 46 && questionNumber <= 50) return "contabilidade-geral";
  if (questionNumber >= 51 && questionNumber <= 60) return "estatistica";

  const content = normalize(text);
  if (/constituicao do estado de pernambuco|estatuto do policial civil|6[.,]425\/1972|6[.,]123\/1968|137\/2008|317\/2015/.test(content)) {
    return "legislacao-estadual";
  }
  if (/codigo de processo penal|direito processual penal|inquerito policial|prisao temporaria|liberdade provisoria|juizado especial criminal|investigacao criminal|corpo de delito/.test(content)) {
    return "direito-processual-penal";
  }
  if (/constituicao federal|constituicao da republica|direito constitucional|poder constituinte|controle de constitucionalidade|direitos e garantias fundamentais|poder legislativo|poder judiciario/.test(content)) {
    return "direito-constitucional";
  }
  if (/direito administrativo|ato administrativo|improbidade administrativa|licitacoes|processo administrativo|poder de policia|agente publico|servicos publicos|administracao publica/.test(content)) {
    return "direito-administrativo";
  }
  if (/codigo penal|direito penal|crime|contravencao penal|crimes contra|lei de drogas|abuso de autoridade|estatuto do desarmamento|crime hediondo/.test(content)) {
    return "direito-penal";
  }
  return null;
}

function classifyClerkQuestion(questionNumber) {
  if (questionNumber >= 21 && questionNumber <= 32) return "lingua-portuguesa";
  if (questionNumber >= 33 && questionNumber <= 38) return "informatica";
  if (questionNumber >= 39 && questionNumber <= 43) return "raciocinio-logico";
  if (questionNumber >= 44 && questionNumber <= 50) return "estatistica";
  if (questionNumber >= 51 && questionNumber <= 60) return "arquivologia";
  return null;
}

function classifyDelegateQuestion(questionNumber) {
  if (questionNumber <= 12) return "direito-constitucional";
  if (questionNumber <= 24) return "direito-administrativo";
  if (questionNumber <= 39) return "direito-penal";
  if (questionNumber <= 54) return "direito-processual-penal";
  if (questionNumber <= 64) return "legislacao-penal-extravagante";
  if (questionNumber <= 69) return "legislacao-estadual";
  if (questionNumber <= 74) return "medicina-legal";
  if (questionNumber <= 79) return "criminologia";
  if (questionNumber <= 85) return "direito-civil-e-empresarial";
  if (questionNumber <= 90) return "direitos-humanos";
  if (questionNumber <= 95) return "direito-tributario";
  return "direito-ambiental";
}

const questions = [];
const sourceSummaries = [];
const roleSubjects = {
  agente: new Set([
    "legislacao-estadual",
    "direito-constitucional",
    "direito-administrativo",
    "direito-penal",
    "direito-processual-penal",
    "lingua-portuguesa",
    "informatica",
    "raciocinio-logico",
    "contabilidade-geral",
    "estatistica",
  ]),
  escrivao: new Set([
    "legislacao-estadual",
    "direito-constitucional",
    "direito-administrativo",
    "direito-penal",
    "direito-processual-penal",
    "lingua-portuguesa",
    "informatica",
    "raciocinio-logico",
    "estatistica",
    "arquivologia",
  ]),
  delegado: new Set([
    "direito-constitucional",
    "direito-administrativo",
    "direito-penal",
    "direito-processual-penal",
    "legislacao-penal-extravagante",
    "legislacao-estadual",
    "medicina-legal",
    "criminologia",
    "direito-civil-e-empresarial",
    "direitos-humanos",
    "direito-tributario",
    "direito-ambiental",
  ]),
};

for (const source of importSources) {
  const document = JSON.parse(
    await readFile(path.resolve(process.cwd(), source.extractedTo), "utf8"),
  );
  const text = document.pages.map((page) => page.text).join("\n");
  const markers = [...text.matchAll(/(?:^|\n)[ \t]*Quest.o\s+(\d{1,3})\b/gim)];
  const sourceRole = source.filename.includes("955PC_PE_DELEGADO")
    ? "delegado"
    : source.filename.includes("PE002")
      ? "escrivao"
      : "agente";
  const sharedBase = source.filename.includes("PECB1");
  const extracted = [];

  for (let index = 0; index < markers.length; index += 1) {
    const marker = markers[index];
    const end = markers[index + 1]?.index ?? text.length;
    const block = text.slice(marker.index, end).trim();
    const questionNumber = Number(marker[1]);
    const justificationMatch = block.match(/\|\|\s*JUSTIFICATIVAS\s*\|\|/i);
    const questionPortion = justificationMatch ? block.slice(0, justificationMatch.index) : block;
    const questionBody = questionPortion.replace(/^Quest.o\s+\d{1,3}\s*/i, "").trim();
    const { stem, options } = parseOptions(questionBody);
    const rationaleText = justificationMatch
      ? block.slice(justificationMatch.index + justificationMatch[0].length)
      : "";
    const rationales = parseRationales(rationaleText);
    const correctRationales = rationales.filter((rationale) => rationale.isCorrect);

    let subjectSlug = null;
    if (sourceRole === "delegado") subjectSlug = classifyDelegateQuestion(questionNumber);
    else if (sourceRole === "escrivao") subjectSlug = classifyClerkQuestion(questionNumber);
    else subjectSlug = classifyAgentQuestion(questionNumber, `${stem} ${rationaleText}`);

    const targetRoles = subjectSlug
      ? sharedBase
        ? ["agente", "escrivao"].filter((role) => roleSubjects[role].has(subjectSlug))
        : roleSubjects[sourceRole].has(subjectSlug)
          ? [sourceRole]
          : []
      : [];

    const validationErrors = [];
    if (!stem || stem.length < 20) validationErrors.push("stem_missing_or_too_short");
    if (options.length !== 5 || options.some((option) => option.text.length === 0)) {
      validationErrors.push("expected_five_nonempty_options");
    }
    if (rationales.length !== 5 || new Set(rationales.map((item) => item.label)).size !== 5) {
      validationErrors.push("expected_five_unique_rationales");
    }
    if (correctRationales.length !== 1) validationErrors.push("expected_one_correct_option");
    if (!subjectSlug) validationErrors.push("subject_unclassified");
    if (!targetRoles.length) validationErrors.push("outside_current_syllabus");
    if (
      containsUnmappedGlyphs(
        [stem, ...options.map((option) => option.text), ...rationales.map((item) => item.explanation)].join(" "),
      )
    ) {
      validationErrors.push("unmapped_pdf_glyphs");
    }

    const stableText = normalize(`${stem}\n${options.map((option) => `${option.label}:${option.text}`).join("\n")}`);
    const question = {
      importKey: `${document.sha256}:${questionNumber}`,
      sourceFilename: source.filename,
      sourceSha256: document.sha256,
      sourceName: "Cebraspe — PCPE 2023",
      sourceUrl: "https://www.cebraspe.org.br/concursos/PC_PE_23",
      sourceYear: 2023,
      sourceRole: sourceRole === "delegado" ? sourceRole : null,
      targetRoles,
      questionNumber,
      subjectSlug,
      type: "multiple_choice",
      origin: "official",
      stem,
      options: options.map((option) => ({
        ...option,
        explanation: rationales.find((rationale) => rationale.label === option.label)?.explanation ?? "",
      })),
      correctLabel: correctRationales[0]?.label ?? null,
      explanation: correctRationales[0]?.explanation ?? "",
      hash: createHash("sha256").update(stableText).digest("hex"),
      validationErrors,
      importable: validationErrors.length === 0,
    };
    questions.push(question);
    extracted.push(question);
  }

  sourceSummaries.push({
    filename: source.filename,
    role: sourceRole,
    questionCount: extracted.length,
    questionNumbers: extracted.map((question) => question.questionNumber),
    importableCount: extracted.filter((question) => question.importable).length,
    unresolvedCount: extracted.filter((question) => !question.importable).length,
    errors: extracted.reduce((counts, question) => {
      for (const error of question.validationErrors) {
        counts[error] = (counts[error] ?? 0) + 1;
      }
      return counts;
    }, {}),
  });
}

const output = { generatedAt: new Date().toISOString(), sourceSummaries, questions };
await writeFile(
  path.join(staging, "parsed-questions.json"),
  `${JSON.stringify(output, null, 2)}\n`,
  "utf8",
);
console.log(JSON.stringify(sourceSummaries, null, 2));
console.log(`Parsed ${questions.length} candidates; output: ${path.join(staging, "parsed-questions.json")}`);
