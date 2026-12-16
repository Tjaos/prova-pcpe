import { describe, expect, it } from "vitest";
import {
  containsUnmappedGlyphs,
  parseOptions,
  parseRationales,
} from "./question-parser-utils.mjs";

describe("PDF question parsing", () => {
  it("uses line-start alternative markers and ignores A/B/C references in the stem", () => {
    const text = [
      "A pergunta cita os contratos A, B e C.",
      "A concessão patrocinada, nos contratos A, B e C.",
      "B concessão administrativa, nos contratos A, B e C.",
      "C concessão patrocinada apenas em A e B.",
      "D concessão administrativa apenas em A e B.",
      "E concessão patrocinada apenas em A e C.",
    ].join("\n");

    const parsed = parseOptions(text);

    expect(parsed.options.map((option) => option.label)).toEqual(["A", "B", "C", "D", "E"]);
    expect(parsed.stem).toContain("contratos A, B e C");
    expect(parsed.options[1].text).toContain("contratos A, B e C");
  });

  it("reads only the first explicit correctness marker in each rationale", () => {
    const rationales = parseRationales(
      "||A|| - INCORRETA. A opção correta seria outra.*/" +
        "||B|| - CORRETA. Fundamentação da resposta.*/" +
        "||C|| - ERRADO.*/" +
        "||D|| - CERTO.*/" +
        "||E|| - INCORRETO.*/",
    );

    expect(rationales.map((item) => item.isCorrect)).toEqual([
      false,
      true,
      false,
      true,
      false,
    ]);
  });

  it("flags unsupported embedded-font glyphs without rejecting Portuguese text", () => {
    expect(containsUnmappedGlyphs("A questão contém caracteres ᡶ ⡩ sem mapeamento.")).toBe(
      true,
    );
    expect(containsUnmappedGlyphs("Constituição e legislação estadual.")).toBe(false);
  });
});
