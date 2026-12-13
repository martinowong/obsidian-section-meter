export type LegacyLabelStyle =
  | "words"
  | "time"
  | "characters"
  | "words-and-time"
  | "words-and-minutes"
  | "words-and-characters"
  | "characters-and-time"
  | "words-characters-and-time";

export interface SectionMeterSettings {
  enabled: boolean;
  wordsPerMinute: number;
  showWords: boolean;
  showTiming: boolean;
  showCharacters: boolean;
  compactMode: boolean;
  compactWordsLabel: string;
  compactCharactersLabel: string;
  compactMinutesLabel: string;
  showTimeAsMinutesOnly: boolean;
  countCharactersWithSpaces: boolean;
  excludeMarker: string;
  labelSeparator: string;
  minimumWordCount: number;
  hideEmptySections: boolean;
  showHeadingStats: boolean;
  showInlineTitleStats: boolean;
  showStatusBarNoteStats: boolean;
  showStatusBarSelectionStats: boolean;
  showStatusBarWords: boolean;
  showStatusBarTiming: boolean;
  showStatusBarCharacters: boolean;
  targetOverageWarningPercent: number;
  targetProgressLabelStyle: TargetProgressLabelStyle;
  targetPresets: string;
  notifyOnTargetReached: boolean;
  classicTargetColors: boolean;
  showTargetChips: boolean;
  mobileStickySectionMeter: boolean;
  mobileMeterPosition: MobileMeterPosition;
  previewSticky: boolean;
}

export interface HeadingSection {
  level: number;
  title: string;
  line: number;
  from: number;
  headingEnd: number;
  contentFrom: number;
  to: number;
}

export interface SectionMeterSummary extends HeadingSection {
  wordCount: number;
  characterCount: number;
  seconds: number;
  label: string;
  target: WritingTargetProgress | null;
}

export interface NoteMeterSummary {
  wordCount: number;
  characterCount: number;
  seconds: number;
  label: string;
  target: WritingTargetProgress | null;
}

export interface ReadingTimeSummaries {
  sections: SectionMeterSummary[];
  note: NoteMeterSummary;
}

export type WritingTargetMetric = "words" | "characters" | "reading-time";
export type TargetProgressLabelStyle = "count" | "percentage" | "remaining";
export type MobileMeterPosition = "top" | "bottom";

const TARGET_PROGRESS_LABEL_STYLES: readonly TargetProgressLabelStyle[] = [
  "count",
  "percentage",
  "remaining"
];

export function getNextTargetProgressLabelStyle(
  current: TargetProgressLabelStyle
): TargetProgressLabelStyle {
  const currentIndex = TARGET_PROGRESS_LABEL_STYLES.indexOf(current);
  return TARGET_PROGRESS_LABEL_STYLES[
    (currentIndex + 1) % TARGET_PROGRESS_LABEL_STYLES.length
  ];
}

export interface WritingTarget {
  metric: WritingTargetMetric;
  targetValue: number;
}

export interface WritingTargetProgress extends WritingTarget {
  currentValue: number;
  percent: number;
  isComplete: boolean;
  isOverageWarning: boolean;
  label: string;
}

export type WritingTargetScope = "note" | "section";

export interface WritingTargetTextEdit {
  from: number;
  to: number;
  text: string;
}

interface ParsedLine {
  text: string;
  from: number;
  to: number;
  lineBreakTo: number;
}

interface HeadingCandidate {
  level: number;
  title: string;
  line: number;
  from: number;
  headingEnd: number;
  contentFrom: number;
}

export interface WritingTargetLine extends WritingTarget {
  line: number;
  from: number;
  to: number;
  lineBreakTo: number;
}

const DEFAULT_WORDS_PER_MINUTE = 200;

export function parseHeadingSections(markdown: string): HeadingSection[] {
  const lines = splitLines(withoutMarkdownComments(markdown, true));
  const headings: HeadingCandidate[] = [];
  let inFence: Fence | null = null;
  let inFrontmatter = lines[0]?.text.trim() === "---";

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const trimmed = line.text.trim();

    if (inFrontmatter) {
      if (index > 0 && (trimmed === "---" || trimmed === "...")) {
        inFrontmatter = false;
      }
      continue;
    }

    const fence = parseFence(line.text);
    if (fence) {
      if (!inFence) {
        inFence = fence;
      } else if (closesFence(inFence, fence)) {
        inFence = null;
      }
      continue;
    }

    if (inFence) {
      continue;
    }

    const heading = parseAtxHeading(line.text);
    if (!heading) {
      continue;
    }

    headings.push({
      ...heading,
      line: index,
      from: line.from,
      headingEnd: line.to,
      contentFrom: line.lineBreakTo
    });
  }

  const sections = new Array<HeadingSection>(headings.length);
  const openHeadingIndexes: number[] = [];

  headings.forEach((heading, index) => {
    while (openHeadingIndexes.length > 0) {
      const previousIndex = openHeadingIndexes[openHeadingIndexes.length - 1];
      if (headings[previousIndex].level < heading.level) {
        break;
      }

      const previousHeading = headings[previousIndex];
      sections[previousIndex] = {
        ...previousHeading,
        to: heading.from
      };
      openHeadingIndexes.pop();
    }

    openHeadingIndexes.push(index);
  });

  for (const index of openHeadingIndexes) {
    sections[index] = {
      ...headings[index],
      to: markdown.length
    };
  }

  return sections;
}

export function summarizeSectionReadingTimes(
  markdown: string,
  settings: SectionMeterSettings
): SectionMeterSummary[] {
  const targets = parseWritingTargetLines(markdown);
  const sections = parseHeadingSections(markdown);
  const countable = maskExcludedText(markdown, settings.excludeMarker);

  return summarizeParsedSections(countable, settings, sections, targets);
}

export function summarizeReadingTimes(
  markdown: string,
  settings: SectionMeterSettings
): ReadingTimeSummaries {
  const targets = parseWritingTargetLines(markdown);
  const sections = parseHeadingSections(markdown);
  const countable = maskExcludedText(markdown, settings.excludeMarker);

  return {
    sections: summarizeParsedSections(countable, settings, sections, targets),
    note: summarizeParsedNote(countable, settings, sections, targets)
  };
}

function summarizeParsedSections(
  markdown: string,
  settings: SectionMeterSettings,
  sections: HeadingSection[],
  targets: WritingTargetLine[]
): SectionMeterSummary[] {
  const targetsBySectionFrom = mapTargetsToSections(sections, targets);

  return sections.map((section) => {
    const content = markdown.slice(section.contentFrom, section.to);
    const readableText = stripMarkdownToReadableText(content, false);
    const { wordCount, characterCount } = countReadableStats(
      readableText,
      settings.countCharactersWithSpaces
    );
    const seconds = estimateSeconds(wordCount, settings.wordsPerMinute);
    const target = targetsBySectionFrom.get(section.from) ?? null;

    return {
      ...section,
      wordCount,
      characterCount,
      seconds,
      label: formatReadingTime(wordCount, characterCount, settings),
      target: target
        ? createWritingTargetProgress(target, wordCount, characterCount, seconds, settings)
        : null
    };
  });
}

export function summarizeNoteReadingTime(
  markdown: string,
  settings: SectionMeterSettings
): NoteMeterSummary {
  const targets = parseWritingTargetLines(markdown);
  const sections = parseHeadingSections(markdown);
  const countable = maskExcludedText(markdown, settings.excludeMarker);

  return summarizeParsedNote(countable, settings, sections, targets);
}

function summarizeParsedNote(
  markdown: string,
  settings: SectionMeterSettings,
  sections: HeadingSection[],
  targets: WritingTargetLine[]
): NoteMeterSummary {
  const readableText = stripMarkdownToReadableText(markdown);
  const { wordCount, characterCount } = countReadableStats(
    readableText,
    settings.countCharactersWithSpaces
  );
  const noteTarget = findNoteTargetLine(markdown, sections, targets);
  const seconds = estimateSeconds(wordCount, settings.wordsPerMinute);

  return {
    wordCount,
    characterCount,
    seconds,
    label: formatReadingTime(wordCount, characterCount, settings),
    target: noteTarget
      ? createWritingTargetProgress(
        noteTarget,
        wordCount,
        characterCount,
        seconds,
        settings
      )
      : null
  };
}

export function getActiveSectionTargetAtPosition(
  summaries: SectionMeterSummary[],
  position: number
): WritingTargetProgress | null {
  return getActiveSectionTargetSummaryAtPosition(summaries, position)?.target ?? null;
}

export function getActiveSectionTargetSummaryAtPosition(
  summaries: SectionMeterSummary[],
  position: number
): SectionMeterSummary | null {
  const documentEnd = summaries.reduce(
    (furthestEnd, summary) => Math.max(furthestEnd, summary.to),
    0
  );

  for (let index = summaries.length - 1; index >= 0; index--) {
    const summary = summaries[index];
    const containsPosition = position >= summary.from
      && (position < summary.to || (position === documentEnd && summary.to === documentEnd));

    if (containsPosition && summary.target) {
      return summary;
    }
  }

  return null;
}

export function getActiveWritingTargetAtPosition(
  summaries: SectionMeterSummary[],
  noteTarget: WritingTargetProgress | null,
  position: number
): WritingTargetProgress | null {
  return getActiveSectionTargetAtPosition(summaries, position) ?? noteTarget;
}

export function shouldShowSummary(
  summary: SectionMeterSummary,
  settings: SectionMeterSettings
): boolean {
  if (settings.hideEmptySections && summary.wordCount === 0) {
    return false;
  }

  return summary.wordCount >= Math.max(0, settings.minimumWordCount);
}

export function countReadableWords(markdown: string, excludeMarker = ""): number {
  const countable = maskExcludedText(markdown, excludeMarker);
  return countReadableStats(stripMarkdownToReadableText(countable), true).wordCount;
}

export function countReadableCharacters(
  markdown: string,
  includeSpaces = true,
  excludeMarker = ""
): number {
  const countable = maskExcludedText(markdown, excludeMarker);
  return countReadableStats(stripMarkdownToReadableText(countable), includeSpaces).characterCount;
}

export function parseWritingTargetLine(line: string): WritingTarget | null {
  // An exact marker, explicit separator and unit keep ordinary prose intact.
  if (/[\r\n]/.test(line)) return null;
  const match = /^ {0,3}Target(?:[ \t]*:[ \t]*|[ \t]+)(.+)$/i.exec(line);
  if (!match) {
    return null;
  }

  const value = match[1].trim();
  const countTarget = parseCountWritingTarget(value);
  if (countTarget) {
    return countTarget;
  }

  return parseReadingTimeWritingTarget(value);
}

export function formatWritingTargetLine(target: WritingTarget): string {
  if (target.metric === "words") {
    return `Target: ${target.targetValue} words`;
  }

  if (target.metric === "characters") {
    return `Target: ${target.targetValue} characters`;
  }

  const minutes = Math.floor(target.targetValue / 60);
  const seconds = target.targetValue % 60;
  if (minutes === 0) {
    return `Target: ${seconds}s`;
  }
  return seconds > 0
    ? `Target: ${minutes}m ${seconds}s`
    : `Target: ${minutes}m`;
}

export function formatWritingTargetCountLabel(
  target: Pick<WritingTargetProgress, "metric" | "currentValue" | "targetValue">
): string {
  if (target.metric === "reading-time") {
    return `${formatSeconds(target.currentValue)} / ${formatSeconds(target.targetValue)}`;
  }

  const unit = target.metric === "words" ? "w" : "c";
  return `${target.currentValue} / ${target.targetValue} ${unit}`;
}

export function createWritingTargetTextEdit(
  markdown: string,
  scope: WritingTargetScope,
  position: number,
  target: WritingTarget | null
): WritingTargetTextEdit | null {
  const sections = parseHeadingSections(markdown);
  const targets = parseWritingTargetLines(markdown);
  const existingTarget = scope === "note"
    ? findNoteTargetLine(markdown, sections, targets)
    : findSectionTargetLineAtPosition(position, sections, targets);

  if (existingTarget) {
    return target
      ? {
        from: existingTarget.from,
        to: existingTarget.to,
        text: formatWritingTargetLine(target)
      }
      : {
        from: existingTarget.from,
        to: existingTarget.lineBreakTo,
        text: ""
      };
  }

  if (!target) {
    return null;
  }

  const targetLine = formatWritingTargetLine(target);
  if (scope === "note") {
    const insertionOffset = getNoteTargetInsertionOffset(markdown);
    return {
      from: insertionOffset,
      to: insertionOffset,
      text: formatInsertedTargetLine(markdown, insertionOffset, targetLine)
    };
  }

  const section = findSectionAtPosition(position, sections, markdown.length);
  if (!section) {
    return null;
  }

  return {
    from: section.contentFrom,
    to: section.contentFrom,
    text: formatInsertedTargetLine(markdown, section.contentFrom, targetLine)
  };
}

function countWords(readable: string): number {
  // Apostrophes and hyphens join word parts, including the typographic ones
  // editors insert automatically: ’ ‘ ʼ and ‐ ‑ (so "John’s" is one word).
  const words = readable.match(/[\p{L}\p{N}]+(?:['\u2018\u2019\u02BC\u2010\u2011-][\p{L}\p{N}]+)*/gu);
  return words?.length ?? 0;
}

function countReadableStats(
  readable: string,
  includeSpaces: boolean
): { wordCount: number; characterCount: number } {
  let wordCount = 0;
  let characterCount = 0;
  let inWord = false;
  let atLineStart = true;
  let pendingHorizontalSpaces = 0;
  let pendingLineBreak = false;

  for (let index = 0; index < readable.length; index++) {
    const code = readable.charCodeAt(index);
    if (!isAsciiStatsCode(code)) {
      return {
        wordCount: countWords(readable),
        characterCount: countCharacters(readable, includeSpaces)
      };
    }

    const isWordCharacter = isAsciiAlphaNumericCode(code);

    if (isWordCharacter) {
      if (!inWord) {
        wordCount++;
      }
      inWord = true;
    } else if ((code === 39 || code === 45)
      && inWord
      && isAsciiAlphaNumericCode(readable.charCodeAt(index + 1))) {
      inWord = true;
    } else {
      inWord = false;
    }

    if (code === 10 || code === 13) {
      if (code === 13 && readable.charCodeAt(index + 1) === 10) {
        index++;
      }
      pendingHorizontalSpaces = 0;
      pendingLineBreak = true;
      atLineStart = true;
      continue;
    }

    if (code === 32 || code === 9) {
      if (!atLineStart) {
        pendingHorizontalSpaces++;
      }
      continue;
    }

    if (includeSpaces) {
      if (pendingLineBreak) {
        characterCount++;
      } else {
        characterCount += pendingHorizontalSpaces;
      }
    }

    pendingHorizontalSpaces = 0;
    pendingLineBreak = false;
    atLineStart = false;
    characterCount++;
  }

  return { wordCount, characterCount };
}

function isAsciiStatsCode(code: number): boolean {
  return code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 126);
}

function isAsciiAlphaNumericCode(code: number): boolean {
  return (code >= 48 && code <= 57)
    || (code >= 65 && code <= 90)
    || (code >= 97 && code <= 122);
}

function countCharacters(readable: string, includeSpaces: boolean): number {
  const lineTrimmed = readable.replace(/^[^\S\r\n]+|[^\S\r\n]+$/gm, "");
  const hasContent = /\S/.test(lineTrimmed);
  const keepLeadingBreak = hasContent && /^(?:\r\n|\r|\n)/.test(lineTrimmed);
  let normalized = lineTrimmed
    .replace(/\t/g, " ")
    .replace(/(?:\r\n|\r|\n)+/g, " ");

  if (!keepLeadingBreak) {
    normalized = normalized.replace(/^ +/, "");
  }

  normalized = normalized.replace(/ +$/, "");

  const countable = includeSpaces ? normalized : normalized.replace(/\s/g, "");
  return Array.from(countable).length;
}

export function estimateSeconds(wordCount: number, wordsPerMinute: number): number {
  if (wordCount <= 0) {
    return 0;
  }

  const safeWordsPerMinute = Number.isFinite(wordsPerMinute) && wordsPerMinute > 0
    ? wordsPerMinute
    : DEFAULT_WORDS_PER_MINUTE;

  return Math.max(1, Math.ceil((wordCount / safeWordsPerMinute) * 60));
}

export function formatReadingTime(
  wordCount: number,
  characterCount: number,
  settings: Pick<
    SectionMeterSettings,
    | "wordsPerMinute"
    | "showWords"
    | "showTiming"
    | "showCharacters"
    | "compactMode"
    | "compactWordsLabel"
    | "compactCharactersLabel"
    | "compactMinutesLabel"
    | "showTimeAsMinutesOnly"
    | "labelSeparator"
  >
): string {
  const wordCompactLabel = normalizeCompactLabel(settings.compactWordsLabel, "w");
  const characterCompactLabel = normalizeCompactLabel(settings.compactCharactersLabel, "char");
  const minuteCompactLabel = normalizeCompactLabel(settings.compactMinutesLabel, "m");
  const wordLabel = settings.compactMode
    ? `${wordCount}${wordCompactLabel}`
    : `${wordCount} ${wordCount === 1 ? "word" : "words"}`;
  const characterLabel = settings.compactMode
    ? `${characterCount} ${characterCompactLabel}`
    : `${characterCount} ${characterCount === 1 ? "character" : "characters"}`;
  const timeLabel = formatDisplaySeconds(
    estimateSeconds(wordCount, settings.wordsPerMinute),
    settings.compactMode || settings.showTimeAsMinutesOnly,
    settings.compactMode ? minuteCompactLabel : "m"
  );
  const parts: string[] = [];

  if (settings.showWords) {
    parts.push(wordLabel);
  }

  if (settings.showCharacters) {
    parts.push(characterLabel);
  }

  if (settings.showTiming) {
    parts.push(timeLabel);
  }

  return parts.length > 0 ? parts.join(formatSeparator(settings.labelSeparator)) : timeLabel;
}

export function formatSeparator(separator: string): string {
  const character = Array.from(separator.trim())[0] ?? ",";
  return [",", ".", ";", ":"].includes(character) ? `${character} ` : ` ${character} `;
}

export function formatSeconds(totalSeconds: number): string {
  const safeSeconds = Number.isFinite(totalSeconds) && totalSeconds > 0
    ? Math.ceil(totalSeconds)
    : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
}

function formatDisplaySeconds(totalSeconds: number, minutesOnly: boolean, minuteLabel: string): string {
  const safeSeconds = Number.isFinite(totalSeconds) && totalSeconds > 0
    ? Math.ceil(totalSeconds)
    : 0;

  if (!minutesOnly) {
    return formatSeconds(safeSeconds);
  }

  if (safeSeconds < 60) {
    return `${safeSeconds}s`;
  }

  return `${Math.round(safeSeconds / 60)}${minuteLabel}`;
}

function normalizeCompactLabel(value: string, fallback: string): string {
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : fallback;
}

function stripMarkdownToReadableText(markdown: string, isWholeDocument = true): string {
  if (markdown.includes(EXCLUDED_TEXT_MASK)) {
    // Excluded text collapses to one space, like a comment, so it adds nothing
    // to character counts and cannot join the words on either side.
    markdown = markdown.replace(EXCLUDED_TEXT_PATTERN, " ");
  }
  markdown = withoutMarkdownComments(markdown, false, isWholeDocument);
  if (canUsePlainTextFastPath(markdown)) {
    return stripPlainText(markdown);
  }

  // Target lines are common in otherwise plain notes but rule out the fast path.
  // The full path removes them too, so drop them and check again.
  if (/^ {0,3}target/im.test(markdown)) {
    const withoutTargets = removeWritingTargetLines(markdown);
    if (withoutTargets !== markdown && canUsePlainTextFastPath(withoutTargets)) {
      return stripPlainText(withoutTargets);
    }
  }

  let text = isWholeDocument ? removeFrontmatter(markdown) : markdown;
  text = removeFencedCodeBlocks(text);
  text = removeWritingTargetLines(text);
  text = removeHtmlBlocks(text);
  text = text.replace(/^ {0,3}\|?(?:[ \t]*:?-{3,}:?[ \t]*\|)+[ \t]*:?-{3,}:?[ \t]*\|?[ \t]*$/gm, "");
  text = text.replace(/^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/gm, "");
  text = text.replace(/[ \t]*!\[\[[^\]]+\]\][ \t]*/g, " ");
  text = text.replace(/[ \t]*!\[[^\]]*]\([^)]*\)[ \t]*/g, " ");
  text = text.replace(/[ \t]*`[^`\n]*`[ \t]*/g, " ");
  text = text.replace(/\[\[([^\]|]+)\|([^\]]+)]]/g, "$2");
  text = text.replace(/\[\[([^\]]+)]]/g, "$1");
  text = text.replace(/\[([^\]]+)]\([^)]*\)/g, "$1");
  // Quotes and list markers first, so "## 1. Intro" keeps its number as the
  // plain-text path does, while "> - item" still loses both markers.
  text = text.replace(/^[ \t]{0,3}>[ \t]?/gm, "");
  text = text.replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[[ xX-]\][ \t]+/gm, "");
  text = text.replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, "");
  text = text.replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "");
  text = text.replace(/[ \t]+#+[ \t]*$/gm, "");
  text = text.replace(/[*_~]/g, "");
  text = text.replace(/[ \t]*\|[ \t]*/g, " ");
  text = text.replace(/[=#{}[\]]/g, "");
  text = text.replace(/<!--[\s\S]*?-->/g, "");
  text = text.replace(/<\/?[A-Za-z][^<>\n]*>/g, "");
  return text;
}

// Block-level HTML is hidden; inline tags such as <b> only lose their tags.
const INLINE_HTML_TAGS = new Set(["a", "abbr", "b", "br", "cite", "code", "del", "em", "font", "i",
  "img", "ins", "kbd", "mark", "q", "s", "small", "span", "strong", "sub", "sup", "u"]);

function removeHtmlBlocks(markdown: string): string {
  if (!markdown.includes("<")) {
    return markdown;
  }

  // An element alone on one line, with no second closing tag inside it.
  let text = markdown.replace(
    /^ {0,3}<([A-Za-z][\w-]*)(?:\s[^<>\n]*)?>(?:(?!<\/\1>)[^\n])*<\/\1>[ \t]*$/gm,
    (element, tag: string) => INLINE_HTML_TAGS.has(tag.toLowerCase()) ? element : ""
  );
  // A block whose opening and closing tags are on their own lines.
  text = text.replace(
    /^ {0,3}<([A-Za-z][\w-]*)(?:\s[^<>\n]*)?>[ \t]*\n[\s\S]*?^ {0,3}<\/\1>[ \t]*$/gm,
    (element, tag: string) => INLINE_HTML_TAGS.has(tag.toLowerCase()) ? element : ""
  );
  // Any remaining tag alone on its line.
  return text.replace(/^ {0,3}<\/?[A-Za-z][^<>\n]*>[ \t]*$/gm, "");
}

function stripPlainText(markdown: string): string {
  return markdown
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/\s+#+\s*$/gm, "")
    .replace(/#/g, "");
}

function canUsePlainTextFastPath(markdown: string): boolean {
  const firstLineEnd = markdown.indexOf("\n");
  const firstLine = markdown.slice(0, firstLineEnd === -1 ? markdown.length : firstLineEnd);
  if (firstLine.trim() === "---") {
    return false;
  }

  return !/[`*_~[\]!<>{}|=]/.test(markdown)
    && !/^ {0,3}(?:Target(?:[ \t]*:|[ \t]+)|>)/im.test(markdown)
    && !/^[ \t]*(?:[-+]|\d+[.)])[ \t]/m.test(markdown)
    && !/^ {0,3}-{3,}[ \t]*$/m.test(markdown);
}

export function parseWritingTargetLines(markdown: string): WritingTargetLine[] {
  const lines = splitLines(withoutMarkdownComments(markdown, true));
  const targets: WritingTargetLine[] = [];
  let inFence: Fence | null = null;
  let inFrontmatter = lines[0]?.text.trim() === "---";

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const trimmed = line.text.trim();

    if (inFrontmatter) {
      if (index > 0 && (trimmed === "---" || trimmed === "...")) {
        inFrontmatter = false;
      }
      continue;
    }

    const fence = parseFence(line.text);
    if (fence) {
      if (!inFence) {
        inFence = fence;
      } else if (closesFence(inFence, fence)) {
        inFence = null;
      }
      continue;
    }

    if (inFence) {
      continue;
    }

    const target = parseWritingTargetLine(line.text);
    if (!target) {
      continue;
    }

    targets.push({
      ...target,
      line: index,
      from: line.from,
      to: line.to,
      lineBreakTo: line.lineBreakTo
    });
  }

  return targets;
}

function findNoteTargetLine(
  markdown: string,
  sections: HeadingSection[],
  targets: WritingTargetLine[]
): WritingTargetLine | null {
  const firstHeadingFrom = sections[0]?.from ?? markdown.length;
  return targets.find((target) => target.from < firstHeadingFrom) ?? null;
}

function mapTargetsToSections(
  sections: HeadingSection[],
  targets: WritingTargetLine[]
): Map<number, WritingTargetLine> {
  const targetsBySectionFrom = new Map<number, WritingTargetLine>();
  let sectionIndex = -1;

  for (const target of targets) {
    while (sectionIndex + 1 < sections.length
      && sections[sectionIndex + 1].from < target.from) {
      sectionIndex++;
    }

    const section = sections[sectionIndex];
    if (section
      && target.from >= section.contentFrom
      && target.from < section.to
      && !targetsBySectionFrom.has(section.from)) {
      targetsBySectionFrom.set(section.from, target);
    }
  }

  return targetsBySectionFrom;
}

function findSectionTarget(
  section: HeadingSection,
  sections: HeadingSection[],
  targets: WritingTargetLine[]
): WritingTargetLine | null {
  return targets.find((target) => {
    if (target.from < section.contentFrom || target.from >= section.to) {
      return false;
    }

    const owningSection = findNearestHeadingSectionBefore(target.from, sections);
    return owningSection?.from === section.from;
  }) ?? null;
}

function findNearestHeadingSectionBefore(
  position: number,
  sections: HeadingSection[]
): HeadingSection | null {
  for (let index = sections.length - 1; index >= 0; index--) {
    if (sections[index].from < position) {
      return sections[index];
    }
  }

  return null;
}

function findSectionTargetLineAtPosition(
  position: number,
  sections: HeadingSection[],
  targets: WritingTargetLine[]
): WritingTargetLine | null {
  const documentEnd = sections.reduce(
    (furthestEnd, section) => Math.max(furthestEnd, section.to),
    0
  );
  const section = findSectionAtPosition(position, sections, documentEnd);
  return section ? findSectionTarget(section, sections, targets) : null;
}

function findSectionAtPosition(
  position: number,
  sections: HeadingSection[],
  documentEnd: number
): HeadingSection | null {
  for (let index = sections.length - 1; index >= 0; index--) {
    const section = sections[index];
    if (position >= section.from
      && (position < section.to || (position === documentEnd && section.to === documentEnd))) {
      return section;
    }
  }

  return null;
}

function getNoteTargetInsertionOffset(markdown: string): number {
  const lines = splitLines(markdown);
  if (lines[0]?.text.trim() !== "---") {
    return 0;
  }

  const closingLine = lines.find((line, index) => (
    index > 0 && (line.text.trim() === "---" || line.text.trim() === "...")
  ));
  return closingLine?.lineBreakTo ?? 0;
}

function formatInsertedTargetLine(
  markdown: string,
  insertionOffset: number,
  targetLine: string
): string {
  const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
  const needsLeadingLineBreak = insertionOffset > 0
    && markdown[insertionOffset - 1] !== "\n"
    && markdown[insertionOffset - 1] !== "\r";
  const prefix = needsLeadingLineBreak ? lineBreak : "";

  if (insertionOffset === markdown.length) {
    return `${prefix}${targetLine}`;
  }

  return markdown.startsWith(lineBreak, insertionOffset)
    ? `${prefix}${targetLine}${lineBreak}`
    : `${prefix}${targetLine}${lineBreak}${lineBreak}`;
}

function createWritingTargetProgress(
  target: WritingTarget,
  wordCount: number,
  characterCount: number,
  seconds: number,
  settings: Pick<SectionMeterSettings, "targetOverageWarningPercent" | "targetProgressLabelStyle">
): WritingTargetProgress {
  const currentValue = getTargetCurrentValue(target.metric, wordCount, characterCount, seconds);
  const percent = target.targetValue > 0
    ? (currentValue / target.targetValue) * 100
    : 0;
  const overageThreshold = target.targetValue * (settings.targetOverageWarningPercent / 100);

  return {
    ...target,
    currentValue,
    percent,
    isComplete: currentValue >= target.targetValue,
    isOverageWarning: currentValue >= overageThreshold,
    label: formatWritingTargetProgressLabel(
      target.metric,
      currentValue,
      target.targetValue,
      percent,
      settings.targetProgressLabelStyle
    )
  };
}

function getTargetCurrentValue(
  metric: WritingTargetMetric,
  wordCount: number,
  characterCount: number,
  seconds: number
): number {
  if (metric === "words") {
    return wordCount;
  }

  if (metric === "characters") {
    return characterCount;
  }

  return seconds;
}

function formatWritingTargetProgressLabel(
  metric: WritingTargetMetric,
  currentValue: number,
  targetValue: number,
  percent: number,
  labelStyle: TargetProgressLabelStyle
): string {
  if (labelStyle === "percentage") {
    return `${Math.round(percent)}%`;
  }

  if (labelStyle === "remaining") {
    if (currentValue === targetValue) {
      return "Reached";
    }

    const difference = Math.abs(targetValue - currentValue);
    const direction = currentValue < targetValue ? "left" : "over";
    if (metric === "reading-time") {
      return `${formatSeconds(difference)} ${direction}`;
    }

    const unit = metric === "words" ? "word" : "character";
    return `${difference} ${unit}${difference === 1 ? "" : "s"} ${direction}`;
  }

  if (metric === "reading-time") {
    return `${formatSeconds(currentValue)} / ${formatSeconds(targetValue)}`;
  }

  const unit = metric === "words" ? "w" : "c";
  return `${currentValue} / ${targetValue} ${unit}`;
}

function parseCountWritingTarget(value: string): WritingTarget | null {
  const match = /^([0-9][0-9,]*)[ \t]*(w|words?|chars?|characters?)$/i.exec(value);
  if (!match) {
    return null;
  }

  const targetValue = parseTargetInteger(match[1]);
  if (targetValue <= 0) {
    return null;
  }

  return {
    metric: /^(?:w|words?)$/i.test(match[2]) ? "words" : "characters",
    targetValue
  };
}

function parseReadingTimeWritingTarget(value: string): WritingTarget | null {
  const normalized = value.toLowerCase().trim();
  const secondsOnly = /^(\d+)[ \t]*(?:s|sec|secs|second|seconds)$/.exec(normalized);
  if (secondsOnly) {
    const targetValue = Number(secondsOnly[1]);
    return Number.isSafeInteger(targetValue) && targetValue > 0
      ? { metric: "reading-time", targetValue }
      : null;
  }

  const match = /^(\d+)[ \t]*(?:m|min|mins|minute|minutes)(?:[ \t]+(\d+)[ \t]*(?:s|sec|secs|second|seconds))?$/.exec(normalized);
  if (!match) {
    return null;
  }

  const minutes = Number(match[1]);
  const seconds = match[2] ? Number(match[2]) : 0;
  const targetValue = (minutes * 60) + seconds;

  // With minutes, seconds must be 0-59 so "1m 75s" is not silently accepted.
  return seconds < 60 && Number.isSafeInteger(targetValue) && targetValue > 0
    ? {
      metric: "reading-time",
      targetValue
    }
    : null;
}

function parseTargetInteger(value: string): number {
  // Commas must group thousands; silently stripping arbitrary commas would
  // turn mistakes such as "1,00" or "1,,000" into valid but unintended goals.
  if (!/^(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)$/.test(value)) return 0;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

function removeWritingTargetLines(markdown: string): string {
  const lines = splitLines(markdown);
  let result = "";

  for (const line of lines) {
    if (!parseWritingTargetLine(line.text)) {
      result += markdown.slice(line.from, line.lineBreakTo);
    }
  }

  return result;
}

function removeFrontmatter(markdown: string): string {
  const lines = splitLines(markdown);
  if (lines[0]?.text.trim() !== "---") {
    return markdown;
  }

  const end = lines.find((line, index) => {
    if (index === 0) {
      return false;
    }

    const trimmed = line.text.trim();
    return trimmed === "---" || trimmed === "...";
  });

  if (!end) {
    return markdown;
  }

  return markdown.slice(end.lineBreakTo);
}

// Structural parsing needs original offsets; readable-text counting needs no
// comment-sized whitespace. Both use the same comment/code context.
function withoutMarkdownComments(
  markdown: string,
  preserveOffsets: boolean,
  isWholeDocument = true
): string {
  if (!markdown.includes("<!--") && !markdown.includes("%%")) {
    return markdown;
  }

  const ranges: { from: number; to: number }[] = [];
  const lines = splitLines(markdown);
  let comment: { from: number; close: string } | null = null;
  let fence: Fence | null = null;
  let frontmatter = isWholeDocument && lines[0]?.text.trim() === "---";

  for (const [lineIndex, line] of lines.entries()) {
    if (frontmatter) {
      if (lineIndex > 0 && /^(---|\.\.\.)$/.test(line.text.trim())) {
        frontmatter = false;
      }
      continue;
    }
    if (!comment) {
      const marker = parseFence(line.text);
      if (marker) {
        if (!fence) {
          fence = marker;
        } else if (closesFence(fence, marker)) {
          fence = null;
        }
        continue;
      }
      if (fence) continue;
    }

    let position = line.from;
    while (position < line.to) {
      if (comment) {
        const close = line.text.indexOf(comment.close, position - line.from);
        if (close < 0) break;
        position = line.from + close + comment.close.length;
        ranges.push({ from: comment.from, to: position });
        comment = null;
      } else if (markdown[position] === "`") {
        const ticks = /^`+/.exec(line.text.slice(position - line.from))?.[0] ?? "`";
        const close = line.text.indexOf(ticks, position - line.from + ticks.length);
        position = close >= 0 ? line.from + close + ticks.length : position + ticks.length;
      } else if (markdown.startsWith("<!--", position) || markdown.startsWith("%%", position)) {
        const html = markdown.startsWith("<!--", position);
        comment = { from: position, close: html ? "-->" : "%%" };
        position += html ? 4 : 2;
      } else {
        position++;
      }
    }
  }
  if (comment) ranges.push({ from: comment.from, to: markdown.length });
  if (ranges.length === 0) return markdown;

  const chunks: string[] = [];
  let keptFrom = 0;
  for (const range of ranges) {
    const preceding = markdown.slice(keptFrom, range.from);
    chunks.push(preserveOffsets ? preceding : preceding.replace(/[ \t]*$/, ""));
    chunks.push(preserveOffsets
      ? markdown.slice(range.from, range.to).replace(/[^\r\n]/g, " ")
      : " ");
    keptFrom = range.to;
    if (!preserveOffsets) {
      while (markdown[keptFrom] === " " || markdown[keptFrom] === "\t") keptFrom++;
    }
  }
  chunks.push(markdown.slice(keptFrom));
  return chunks.join("");
}

const EXCLUDED_TEXT_MASK = "\u0000";
const EXCLUDED_TEXT_PATTERN = /[ \t]*\u0000+[ \t]*/g;

export interface TextRange {
  from: number;
  to: number;
}

/**
 * Finds text wrapped in the exclusion marker, such as `^^a note to self^^`.
 * The text stays visible in the note but is left out of every count. Markers
 * in frontmatter, code, and comments are ignored, a pair may span lines, and
 * an unclosed marker counts as normal text.
 */
export function findExcludedRanges(markdown: string, marker: string | undefined): TextRange[] {
  marker = marker?.trim() ?? "";
  if (!marker || !markdown.includes(marker)) {
    return [];
  }

  const ranges: TextRange[] = [];
  const lines = splitLines(markdown);
  let openFrom: number | null = null;
  let commentClose: string | null = null;
  let fence: Fence | null = null;
  let frontmatter = lines[0]?.text.trim() === "---";

  for (const [lineIndex, line] of lines.entries()) {
    if (frontmatter) {
      if (lineIndex > 0 && /^(---|\.\.\.)$/.test(line.text.trim())) {
        frontmatter = false;
      }
      continue;
    }
    if (!commentClose) {
      const fenceMarker = parseFence(line.text);
      if (fenceMarker) {
        if (!fence) {
          fence = fenceMarker;
        } else if (closesFence(fence, fenceMarker)) {
          fence = null;
        }
        continue;
      }
      if (fence) continue;
    }

    let position = line.from;
    while (position < line.to) {
      if (commentClose) {
        const close = line.text.indexOf(commentClose, position - line.from);
        if (close < 0) break;
        position = line.from + close + commentClose.length;
        commentClose = null;
      } else if (markdown[position] === "`") {
        const ticks = /^`+/.exec(line.text.slice(position - line.from))?.[0] ?? "`";
        const close = line.text.indexOf(ticks, position - line.from + ticks.length);
        position = close >= 0 ? line.from + close + ticks.length : position + ticks.length;
      } else if (markdown.startsWith("<!--", position) || markdown.startsWith("%%", position)) {
        const html = markdown.startsWith("<!--", position);
        commentClose = html ? "-->" : "%%";
        position += html ? 4 : 2;
      } else if (markdown.startsWith(marker, position)) {
        if (openFrom === null) {
          openFrom = position;
        } else {
          ranges.push({ from: openFrom, to: position + marker.length });
          openFrom = null;
        }
        position += marker.length;
      } else {
        position++;
      }
    }
  }

  return ranges;
}

/** Blanks excluded text while keeping every offset, so headings and targets still line up. */
function maskExcludedText(markdown: string, marker: string | undefined): string {
  const ranges = findExcludedRanges(markdown, marker);
  if (ranges.length === 0) {
    return markdown;
  }

  let result = "";
  let keptFrom = 0;
  for (const range of ranges) {
    result += markdown.slice(keptFrom, range.from) + EXCLUDED_TEXT_MASK.repeat(range.to - range.from);
    keptFrom = range.to;
  }
  return result + markdown.slice(keptFrom);
}

function removeFencedCodeBlocks(markdown: string): string {
  const lines = splitLines(markdown);
  let result = "";
  let lastKeptOffset = 0;
  let fenceStart = -1;
  let inFence: Fence | null = null;

  for (const line of lines) {
    const fence = parseFence(line.text);
    if (!fence) {
      continue;
    }

    if (!inFence) {
      inFence = fence;
      fenceStart = line.from;
      result += markdown.slice(lastKeptOffset, line.from);
    } else if (closesFence(inFence, fence)) {
      inFence = null;
      result += "\n";
      lastKeptOffset = line.lineBreakTo;
      fenceStart = -1;
    }
  }

  if (inFence && fenceStart >= 0) {
    return result;
  }

  return result + markdown.slice(lastKeptOffset);
}

function splitLines(text: string): ParsedLine[] {
  const lines: ParsedLine[] = [];
  let lineStart = 0;

  while (lineStart <= text.length) {
    const newlineIndex = text.indexOf("\n", lineStart);
    const lineBreakTo = newlineIndex === -1 ? text.length : newlineIndex + 1;
    const lineEnd = newlineIndex === -1 ? text.length : newlineIndex;
    const to = lineEnd > lineStart && text[lineEnd - 1] === "\r" ? lineEnd - 1 : lineEnd;

    lines.push({
      text: text.slice(lineStart, to),
      from: lineStart,
      to,
      lineBreakTo
    });

    if (newlineIndex === -1) {
      break;
    }

    lineStart = newlineIndex + 1;
  }

  return lines;
}

function parseAtxHeading(line: string): Pick<HeadingCandidate, "level" | "title"> | null {
  const match = /^(#{1,6})(?:[ \t]+|$)(.*)$/.exec(line);
  if (!match) {
    return null;
  }

  const title = match[2].replace(/[ \t]+#+[ \t]*$/, "").trim();
  return {
    level: match[1].length,
    title
  };
}

interface Fence {
  marker: string;
  length: number;
  hasInfo: boolean;
}

// Fences may sit inside list items (indented) or blockquotes (after ">").
function parseFence(line: string): Fence | null {
  const match = /^(?:[ \t]*>[ \t]?)*[ \t]*(`{3,}|~{3,})(.*)$/.exec(line);
  if (!match) {
    return null;
  }

  const info = match[2].trim();
  // A backtick fence's info string cannot contain backticks: "```a```" is inline code.
  if (match[1][0] === "`" && info.includes("`")) {
    return null;
  }

  return {
    marker: match[1][0],
    length: match[1].length,
    hasInfo: info.length > 0
  };
}

/** Only a bare fence line, at least as long as the opening one, closes a block. */
function closesFence(open: Fence, line: Fence): boolean {
  return line.marker === open.marker && line.length >= open.length && !line.hasInfo;
}
