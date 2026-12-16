export function normalize(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function parseOptions(questionText) {
  const markers = [...questionText.matchAll(/(?:^|\n)[ \t]*([A-E])(?:[ \t]+|[.)-][ \t]+)/g)].map(
    (match) => ({
      label: match[1],
      markerStart: match.index + match[0].lastIndexOf(match[1]),
      bodyStart: match.index + match[0].length,
    }),
  );
  let sequence = null;
  for (let start = markers.length - 5; start >= 0; start -= 1) {
    if (markers.slice(start, start + 5).map((marker) => marker.label).join("") === "ABCDE") {
      sequence = markers.slice(start, start + 5);
      break;
    }
  }
  if (!sequence) return { stem: questionText.trim(), options: [] };

  const stem = questionText.slice(0, sequence[0].markerStart).trim();
  const options = sequence.map((marker, index) => {
    const end = sequence[index + 1]?.markerStart ?? questionText.length;
    return {
      label: marker.label,
      text: questionText.slice(marker.bodyStart, end).trim(),
    };
  });
  return { stem, options };
}

export function parseRationales(text) {
  const rationales = [];
  const pattern = /\|\|([A-E])\|\|\s*[-–]?\s*([\s\S]*?)(?=\|\|[A-E]\|\||$)/g;
  for (const match of text.matchAll(pattern)) {
    const explanation = match[2].trim();
    const status = explanation.match(
      /(?:^|[\s_])(INCORRET[AO]|CORRET[AO]|ERRADO|CERTO)\b/i,
    )?.[1];
    rationales.push({
      label: match[1],
      explanation,
      isCorrect: Boolean(status && /^(?:CORRET[AO]|CERTO)$/i.test(status)),
    });
  }
  return rationales;
}

export function containsUnmappedGlyphs(value) {
  return /[\uE000-\uF8FF\uFFF0-\uFFFF\u1800-\u18AF\u2800-\u28FF\u3400-\u4DBF\u4E00-\u9FFF]/u.test(
    value,
  );
}
