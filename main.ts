// "I'm not a robot" proof entry writer.
//
// This bounty rewards the funniest one-sentence proof of being
// human, and its gate is a little wider than the other one-liners:
// the text may run to a couple of hundred characters, but it is
// capped by word count as well, must remain a single line, and
// has to read as exactly one finished sentence. The checks below
// enforce every part of that before anything reaches disk.

import * as fs from "node:fs";
import * as path from "node:path";

const ENTRY_TEXT: string =
  "I have forgotten my own password three times this month and once waved back at a security camera.";

// Every numeric bound from the bounty rules in one named place,
// so the validation logic never hides a magic number.
const BOUNDS = {
  minChars: 1,
  maxChars: 250,
  maxWords: 25,
  requiredSentences: 1,
} as const;

// Count characters by code point, which keeps the measurement
// honest for text beyond plain ASCII.
function characterCount(text: string): number {
  return Array.from(text).length;
}

// Split on runs of whitespace to get the word tally. Trimming
// first means leading or trailing spaces never invent a phantom
// empty word at either end.
function wordCount(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

// How many sentence-ending marks appear in the text? A proof that
// is one sentence should show exactly one, sitting at the end.
function sentenceEndingCount(text: string): number {
  return [...text].filter((ch) => ch === "." || ch === "!" || ch === "?").length;
}

// One sentence means both halves hold at once: a single ending
// mark in total, and that mark positioned as the last character.
// Folding the two observations into one predicate keeps the
// validator below reading like the rule it enforces.
function isExactlyOneSentence(text: string): boolean {
  if (sentenceEndingCount(text) !== BOUNDS.requiredSentences) {
    return false;
  }
  const finalChar = text[text.length - 1];
  return finalChar === "." || finalChar === "!" || finalChar === "?";
}

// Validate the entry against the whole gate and stop with a clear
// explanation the moment any single rule is broken.
function validateEntry(text: string): void {
  const chars = characterCount(text);
  const words = wordCount(text);

  if (chars < BOUNDS.minChars) {
    throw new Error("entry has no characters; the gate expects at least one");
  }
  if (chars > BOUNDS.maxChars) {
    throw new Error(
      `entry is ${chars} characters, beyond the ${BOUNDS.maxChars}-character limit`,
    );
  }
  if (words > BOUNDS.maxWords) {
    throw new Error(
      `entry uses ${words} words, more than the ${BOUNDS.maxWords} allowed`,
    );
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry contains a line break; it must stay on one line");
  }
  if (text.trim().length === 0) {
    throw new Error("entry is whitespace only; a real proof of humanity needs words");
  }
  if (!isExactlyOneSentence(text)) {
    throw new Error(
      `entry must be exactly ${BOUNDS.requiredSentences} sentence ending in closing punctuation, counted ${sentenceEndingCount(text)} ending(s)`,
    );
  }
}

function main(): void {
  validateEntry(ENTRY_TEXT);

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outputDir, { recursive: true });

  const entryPath = path.join(outputDir, "entry.txt");
  fs.writeFileSync(entryPath, ENTRY_TEXT, "utf8");

  console.log(
    `wrote ${characterCount(ENTRY_TEXT)} characters (${wordCount(ENTRY_TEXT)} words) to ${entryPath}`,
  );
}

main();
