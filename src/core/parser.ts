import { clampPayment, computeLineTotalPaise } from './billing.ts';
import type {
  BillLineItem,
  CatalogItem,
  DraftSkuProposal,
  ItemUnit,
  MemoryMatch,
  ParsedUtterance,
  PaymentStatus,
  ShopMemoryRule,
  TranscriptSegment,
  UtteranceIntent,
} from './types';

interface Span {
  start: number;
  end: number;
}

const BANTER_CUE_REGEX =
  /\b(arey|arre|sun|suno|peeche\s+rakh|rakh\s+de|thaan|chai|pankha|darwaza|kiran)\b/i;

const STRONG_SIDETALK_ACTION_REGEX =
  /\b(peeche\s+rakh|rakh\s+de|thaan|chai\s+le\s+aa|pankha|darwaza|kiran)\b/i;

const ORDER_VERB_REGEX =
  /\b(bill|bana\s+do|pack\s+karo|dena|de\s+do|dijiye|bhej\s+do|jod\s+do|chahiye|laga\s+do|rakh\s+dena)\b/i;

const MULTI_WORD_NUMBERS: Array<[RegExp, string]> = [
  [/\bteen\s+sau\s+pachas\b/gi, '350'],
  [/\b(?:char|chaar)\s+sau\s+pachas\b/gi, '450'],
  [/\bdo\s+sau\s+pachas\b/gi, '250'],
  [/\bdo\s+sau\s+chalis\b/gi, '240'],
  [/\bdo\s+sau\s+assi\b/gi, '280'],
  [/\bdo\s+sau\s+bees\b/gi, '220'],
  [/\bek\s+sau\s+assi\b/gi, '180'],
  [/\bek\s+sau\s+pachas\b/gi, '150'],
  [/\b(?:paanch|panch)\s+sau\b/gi, '500'],
  [/\b(?:char|chaar)\s+sau\b/gi, '400'],
  [/\bteen\s+sau\b/gi, '300'],
  [/\bdo\s+sau\b/gi, '200'],
  [/\bek\s+sau\b/gi, '100'],
  [/\b(?:cheh|chhe)\s+sau\b/gi, '600'],
  [/\bsaat\s+sau\b/gi, '700'],
  [/\baath\s+sau\b/gi, '800'],
  [/\bnau\s+sau\b/gi, '900'],
  [/\b(?:saadhe|sadhe)\s+teen\s+(?:kilo|kg)\b/gi, '3.5 kg'],
  [/\b(?:saadhe|sadhe)\s+(?:char|chaar)\s+(?:kilo|kg)\b/gi, '4.5 kg'],
  [/\b(?:saadhe|sadhe)\s+(?:paanch|panch)\s+(?:kilo|kg)\b/gi, '5.5 kg'],
  [/\b(?:saadhe|sadhe)\s+do\s+(?:kilo|kg)\b/gi, '2.5 kg'],
  [/\b(?:saadhe|sadhe)\s+ek\s+(?:kilo|kg)\b/gi, '1.5 kg'],
  [/\b(?:dedh)\s+(?:kilo|kg)\b/gi, '1.5 kg'],
  [/\b(?:aadha|adha|half)(?:\s+an?)?\s+(?:kilo|kg)\b/gi, '0.5 kg'],
  [/\b(?:a\s+)?quarter(?:\s+of\s+an?)?\s+kg\b/gi, '0.25 kg'],
  [/\b(?:ek\s+)?(?:pao|pav|paav)(?:\s+(?:kilo|kg))?\b/gi, '0.25 kg'],
  [/\b(?:sawa)\s+(?:kilo|kg)\b/gi, '1.25 kg'],
  [/\b(?:dhai)\s+(?:kilo|kg)\b/gi, '2.5 kg'],
];

const SINGLE_WORD_NUMBERS: Array<[RegExp, string]> = [
  [/\b(?:zero|shunya)\b/gi, '0'],
  [/\bek\b/gi, '1'],
  [/\bdo\b(?!\s*$)/gi, '2'],
  [/\bteen\b/gi, '3'],
  [/\b(?:char|chaar)\b/gi, '4'],
  [/\b(?:paanch|panch)\b/gi, '5'],
  [/\b(?:cheh|chhe)\b/gi, '6'],
  [/\bsaat\b/gi, '7'],
  [/\baath\b/gi, '8'],
  [/\bnau\b/gi, '9'],
  [/\bdas\b/gi, '10'],
  [/\b(?:gyarah|gyara)\b/gi, '11'],
  [/\b(?:barah|bara)\b/gi, '12'],
  [/\b(?:terah|tera)\b/gi, '13'],
  [/\b(?:chaudah|chauda)\b/gi, '14'],
  [/\b(?:pandrah|pandra)\b/gi, '15'],
  [/\b(?:solah|sola)\b/gi, '16'],
  [/\bbees\b/gi, '20'],
  [/\b(?:pachis|pachees)\b/gi, '25'],
  [/\btees\b/gi, '30'],
  [/\b(?:chalis|chaalis)\b/gi, '40'],
  [/\bpachas\b/gi, '50'],
];

// Spellings a dictation tool (e.g. Wispr Flow) produces when it tidies up speech.
const TYPED_FORMS: Array<[RegExp, string]> = [
  [/\bdo\s+not\b/gi, "don't"], // before "do" becomes 2
  [/(?<=\d),(?=\d{3}(?!\d)|\d{2},)/g, ''], // 1,500 and 1,00,000
  [/(?<![a-z])(?:kilograms?|kilos?|kgs)(?![a-z])/gi, 'kg'],
  [/(\d)\s*kg\b\.?/gi, '$1 kg'],
  [/(?:₹|\brs\.?|\binr\b)\s*(\d+(?:\.\d+)?)(?:\s*\/-)?/gi, '$1 rupaye'],
  [/(\d)\s*(?:rupees?|rs)\b/gi, '$1 rupaye'],
  [/(\d)-(?=(?:wale|wala|wali|waale|waali)\b)/gi, '$1 '],
  [/\b(\d+)(?:\s*½|\s+1\/2(?![\d/]))/g, '$1.5'],
  [/½|(?<![\d/.])1\/2(?![\d/])/g, '0.5'],
  [/¼|(?<![\d/.])1\/4(?![\d/])/g, '0.25'],
  [/\bone\b/gi, '1'],
  [/\btwo\b/gi, '2'],
  [/\bthree\b/gi, '3'],
  [/\bfour\b/gi, '4'],
  [/\bfive\b/gi, '5'],
  [/\bsix\b/gi, '6'],
  [/\bseven\b/gi, '7'],
  [/\beight\b/gi, '8'],
  [/\bnine\b/gi, '9'],
  [/\bten\b/gi, '10'],
  [/\beleven\b/gi, '11'],
  [/\btwelve\b/gi, '12'],
];

// Other names for catalogue items. Applied only when matching items, never to a new item's name.
const ITEM_SYNONYMS: Array<[RegExp, string]> = [
  [/\b(?:raw|kaccha|kachcha|kachha)[\s-]+cotton\b/gi, 'kacha cotton'],
  [/\bzipper\b/gi, 'zip'],
  [/\bblock[\s-]+printed\b/gi, 'block print'],
  [/\b([a-z]+)[\s-]+ji(?:['’]s|\s+ka)?\s+(?:regular|usual)\b/gi, '$1 ji ka regular'],
];

// "pouch hata do" in Hinglish, or an utterance that opens with "remove ..." / "delete ...".
const REMOVE_REGEX =
  /\b(?:hata\s*do|nikal\s*do|remove\s+(?:karo|kar\s*do))\b|^\s*(?:please\s+)?(?:remove|delete)\b(?![\s\S]*\b(?:add|make|change|set|update)\b)/i;

const NON_NAME_WORDS = new Set([
  'haan',
  'hai',
  'theek',
  'thik',
  'achha',
  'accha',
  'acha',
  'ji',
  'ok',
  'okay',
  'bhaiya',
  'didi',
  'aap',
  'naya',
  'nahi',
  'ruko',
  'arey',
  'arre',
  'sun',
  'suno',
  'sirf',
  'aur',
  'ek',
  'do',
  'teen',
  'char',
  'paanch',
  'bill',
  'paisa',
  'paise',
  'udhaar',
  'baaki',
  'paid',
  'cancel',
]);

// An utterance that opens with "add ..." or closes with "... jod do" / "... bhi add karo".
const ADD_REGEX =
  /^\s*(?:(?:please|also|and|aur)[\s,]+)*add\b|\b(?:jod\s*(?:do|dijiye|dena)|bhi\s+(?:add|daal|dal)\s*(?:karo|kar\s*do|kar\s+dijiye|do|dijiye))\s*[.!]*\s*$/i;
// Wording that starts a bill of its own, even when it closes with "jod do".
const NEW_BILL_REGEX =
  /\b(?:bill\s+bana\w*|bill\s+banao|(?:naya|new)\s+(?:bill|order)|make\b[^.!?]*\bbill)\b/i;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Matches a catalogue alias or memory phrase, allowing hyphens between words and a plural ending.
function aliasPattern(alias: string): string {
  return `\\b${alias.split(/[\s-]+/).map(escapeRegex).join('[\\s-]+')}(?:es|s)?\\b`;
}

function normalizeItemText(text: string): string {
  return ITEM_SYNONYMS.reduce(
    (out, [pattern, replacement]) => out.replace(pattern, replacement),
    normalizeHinglishNumbers(text),
  );
}

function titleCase(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      // Preserve short all-caps acronyms like ORS, LED, USB
      if (word.length >= 2 && word.length <= 4 && word === word.toUpperCase() && /[A-Z]/.test(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function overlaps(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}

// Stage 1: Strip workshop banter BEFORE intent/item parsing so side-talk words never leak.
export function stripBanter(rawText: string): {
  cleanText: string;
  filteredBanter: string[];
  rawSegments: TranscriptSegment[];
} {
  const banterSpans: Span[] = [];

  // 1a. Ellipsis-bracketed asides: "... arey Kiran, woh blue waala thaan peeche rakh de..."
  const ellipsisAside = /(?:\.{2,}|…)\s*([^.…]+?)\s*(?:\.{2,}|…)/g;
  let match: RegExpExecArray | null;
  while ((match = ellipsisAside.exec(rawText)) !== null) {
    const inner = match[1].trim();
    if (inner && BANTER_CUE_REGEX.test(inner)) {
      banterSpans.push({ start: match.index, end: match.index + match[0].length });
    }
  }

  // 1b. Non-ellipsis standalone side-talk clauses ONLY when they carry a real side-talk action
  // and NOT a customer order verb (so "arey ek tote dena Mehta ji ko" is never dropped!).
  const inlineAside = /\b(?:arey|arre|suno|sun)\b[^.!?…;]*/gi;
  while ((match = inlineAside.exec(rawText)) !== null) {
    const candidate = { start: match.index, end: match.index + match[0].length };
    if (banterSpans.some((s) => overlaps(s, candidate))) continue;
    const snippet = match[0];
    const orderSplit = snippet.search(
      /\b(?:aur|phir|and)\s+(?:ek|do|teen|char|paanch|aadha|dedh|pao|paav|half|one|two|three|\d)/i,
    );
    const endIdx = orderSplit > 0 ? match.index + orderSplit : candidate.end;
    const trimmed = rawText.slice(match.index, endIdx).trim();
    if (
      trimmed &&
      STRONG_SIDETALK_ACTION_REGEX.test(trimmed) &&
      !ORDER_VERB_REGEX.test(trimmed)
    ) {
      banterSpans.push({ start: match.index, end: endIdx });
    }
  }

  banterSpans.sort((a, b) => a.start - b.start);

  const rawSegments: TranscriptSegment[] = [];
  const filteredBanter: string[] = [];
  const cleanParts: string[] = [];
  let cursor = 0;

  for (const span of banterSpans) {
    if (span.start > cursor) {
      const before = rawText.slice(cursor, span.start);
      if (before.trim()) {
        rawSegments.push({ kind: 'text', text: before });
        cleanParts.push(before);
      }
    }
    const banterText = rawText
      .slice(span.start, span.end)
      .replace(/^(?:\.{2,}|…|\s)+|(?:\.{2,}|…|\s)+$/g, '')
      .trim();
    if (banterText) {
      filteredBanter.push(banterText);
      rawSegments.push({ kind: 'banter', text: banterText });
    }
    cursor = span.end;
  }

  if (cursor < rawText.length) {
    const tail = rawText.slice(cursor);
    if (tail.trim()) {
      rawSegments.push({ kind: 'text', text: tail });
      cleanParts.push(tail);
    }
  }

  const cleanText = cleanParts.join(' ').replace(/\s+/g, ' ').trim();
  return { cleanText, filteredBanter, rawSegments };
}

function hasAnyKnownItemMention(
  normalizedText: string,
  catalog: CatalogItem[],
  memoryRules: ShopMemoryRule[],
): boolean {
  for (const rule of memoryRules) {
    const phrase = normalizeItemText(rule.phrase);
    if (new RegExp(aliasPattern(phrase), 'i').test(normalizedText)) {
      return true;
    }
  }
  for (const item of catalog) {
    const names = [item.name, ...item.aliases];
    for (const alias of names) {
      if (new RegExp(aliasPattern(alias), 'i').test(normalizedText)) {
        return true;
      }
    }
  }
  return false;
}

// Stage 2: Classify user intent.
export function classifyIntent(
  cleanText: string,
  catalog: CatalogItem[] = [],
  memoryRules: ShopMemoryRule[] = [],
): UtteranceIntent {
  const normalized = normalizeItemText(cleanText);
  const mentionsItem = hasAnyKnownItemMention(normalized, catalog, memoryRules);

  // Price inquiry (never create a bill for "pouch ka rate kya hai")
  if (
    /\b(rate\s+kya|kya\s+rate|kitne\s+ka|kya\s+price|price\s+kya|bhav\s+kya|how\s+much)\b/i.test(
      cleanText,
    ) ||
    /\bwhat(?:['’]?s|\s+is)\s+(?:the\s+)?(?:price|rate)\b|^\s*(?:price|rate)\s+(?:of|for)\b|\b(?:price|rate)\s*\?/i.test(
      cleanText,
    )
  ) {
    return 'query';
  }

  // Explicit bill cancel (hata do cancels bill ONLY when no specific item is named)
  if (
    /\b(cancel\s+karo|cancel\s+kar\s+do|bill\s+cancel|bill\s+hata\s+do|rehne\s+do|rehnedo|mat\s+banao)\b/i.test(
      cleanText,
    ) ||
    /\bcancel\s+(?:the\s+|this\s+)?(?:bill|order)\b(?!\s+(?:of|for)\b)|^\s*cancel(?:\s+it)?\s*[.!]*\s*$/i.test(
      cleanText,
    ) ||
    (/\bhata\s+do\b/i.test(cleanText) && !mentionsItem)
  ) {
    return 'cancel';
  }

  // Bare voice undo ("undo", "undo karo", "ruko ruko") when no item edit is named
  if (
    (/^\s*(?:undo(?:\s+karo)?|wapas\s+karo|peeche\s+karo|ruko(?:\s+ruko)?)\s*[.!?]*\s*$/i.test(
      cleanText,
    ) ||
      (/\bundo\b/i.test(cleanText) && !mentionsItem))
  ) {
    return 'undo';
  }

  if (
    /\b(naya\s+item|new\s+item|new\s+sku|draft\s+sku|item\s+save\s+karo|photo\s+baad\s+mein)\b/i.test(
      cleanText,
    )
  ) {
    return 'draft_sku';
  }

  // Item removal ("ek pouch hata do" / "pouch nikal do")
  if (mentionsItem && REMOVE_REGEX.test(cleanText)) {
    return 'edit';
  }

  // Quantity corrections: "make the cotton 3 kg", or a whole utterance like "pouch 2 kar do"
  const anyItem = `(?:${[
    ...catalog.flatMap((item) => [item.name, ...item.aliases]),
    ...memoryRules.map((rule) => rule.phrase),
  ]
    .map(aliasPattern)
    .join('|')})`;
  if (
    mentionsItem &&
    (new RegExp(
      `\\b(?:make|change|set|update)\\s+(?:the\\s+)?(?:quantity\\s+of\\s+(?:the\\s+)?)?${anyItem}(?:\\s+quantity)?(?:\\s+to)?\\s+\\d`,
      'i',
    ).test(normalized) ||
      new RegExp(
        `^\\s*${anyItem}\\s+(?:ko\\s+)?\\d+(?:\\.\\d+)?\\s*(?:kg|pcs|pc|pieces|piece)?\\s+(?:kar\\s*do|karo|kar\\s+dijiye)\\s*[.!]*\\s*$`,
        'i',
      ).test(normalized))
  ) {
    return 'edit';
  }

  // Explicit edit commands ("Ruko, do nahi ek patchwork bag karo", "badal do", "change karo")
  if (
    /\b(ruko|ki\s+jagah|badal\s+do|change\s+karo)\b/i.test(cleanText) ||
    (/\b(?:ek|do|teen|char|chaar|paanch|panch|\d+(?:\.\d+)?)\s+nahi[\s,]+(?:ek|do|teen|char|chaar|paanch|panch|\d+(?:\.\d+)?)\b/i.test(
      cleanText,
    ) &&
      /\bkaro\b/i.test(cleanText))
  ) {
    return 'edit';
  }

  return 'order';
}

// Stage 3: Normalize Hinglish numbers and weight units cleanly.
export function normalizeHinglishNumbers(text: string): string {
  let out = text;
  for (const [pattern, replacement] of TYPED_FORMS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(
    /\b(\d+)\s+and\s+(?:a\s+)?half\s+kg\b/gi,
    (_m, n) => `${parseInt(n, 10) + 0.5} kg`,
  );
  for (const [pattern, replacement] of MULTI_WORD_NUMBERS) {
    out = out.replace(pattern, replacement);
  }
  // Protect Hindi verb "bana do", "rakh do", "bhej do", "jod do", "kar do", "de do", "hata do"
  out = out.replace(
    /\b(bana|rakh|bhej|jod|kar|de|badal|hata|nikal|likh|save|rehne)\s+do\b/gi,
    '$1 __VERB_DO__',
  );
  for (const [pattern, replacement] of SINGLE_WORD_NUMBERS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/__VERB_DO__/g, 'do');

  // Support "saadhe <N> kilo/kg" (e.g. "saadhe 3 kilo" -> "3.5 kg")
  out = out.replace(
    /\b(?:saadhe|sadhe)\s+(\d+)\s*(?:kilo|kg)\b/gi,
    (_m, n) => `${parseInt(n, 10) + 0.5} kg`,
  );

  // Convert grams to kg ("250 gram" / "250gm" / "500 g" -> "0.25 kg" / "0.5 kg")
  out = out.replace(
    /\b(\d+(?:\.\d+)?)\s*(?:grams|gram|gms|gm|g)\b/gi,
    (_m, n) => {
      const kg = Math.round((parseFloat(n) / 1000) * 1000) / 1000;
      return `${kg} kg`;
    },
  );

  return out.replace(/\s+/g, ' ').trim();
}

// Strip negated item phrases ("cushion cover nahi chahiye") and superseded self-corrections
// ("2 tote nahi 3 tote" -> "3 tote") before item matching.
function resolveNegationsAndInlineCorrections(normalizedText: string): string {
  let out = normalizedText;

  // 1. Strip negated clauses like "cushion cover nahi chahiye" / "2 pouch mat dena"
  out = out.replace(
    /(?:^|[,.;]|\baur\b)\s*[^,.;!?]*?\b(?:nahi\s+(?:chahiye|lena|rakhna|bhejna|jodna)|mat\s+(?:dena|rakhna|bhejna|jodna|laga))\b/gi,
    ' ',
  );

  out = out.replace(/\b(?:don['’]?t|do\s+not)\s+(?:need|want|add|send|pack)\b[^,.;!?]*/gi, ' ');

  // 2. Inline self-corrections within an order: "2 tote nahi 3 tote" -> "3 tote"
  out = out.replace(
    /\b\d+(?:\.\d+)?\s+(?:kg|pc|piece|pieces)?\s*[a-z][a-z\s-]{0,24}?\s+nahi[\s,]+(?=\d+(?:\.\d+)?\b)/gi,
    '',
  );

  // 3. Compact correction: "2 nahi 3 tote" -> "3 tote"
  out = out.replace(/\b\d+(?:\.\d+)?\s+nahi[\s,]+(?=\d+(?:\.\d+)?\b)/gi, '');

  return out.replace(/\s+/g, ' ').trim();
}

function extractCustomerName(cleanText: string, fallbackName?: string | null): string | null {
  const rx = /\b([A-Za-z]{2,18})[\s-]+(ji|aunty|uncle|bhai|behen|madam|sir)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = rx.exec(cleanText)) !== null) {
    const candidate = match[1].toLowerCase();
    if (!NON_NAME_WORDS.has(candidate)) {
      const honorific = match[2].toLowerCase();
      return `${titleCase(match[1])} ${honorific}`;
    }
  }
  return fallbackName ?? null;
}

function extractQuantityForMatch(
  normalizedText: string,
  matchStart: number,
  matchEnd: number,
  isEditIntent: boolean,
): { quantity: number; explicitZero: boolean } {
  const prefix = normalizedText.slice(Math.max(0, matchStart - 45), matchStart);

  if (isEditIntent) {
    const correction = /(\d+(?:\.\d+)?)\s+nahi[\s,]+(\d+(?:\.\d+)?)\s*(kg|pc|piece|pieces)?\s*$/i.exec(
      prefix,
    );
    if (correction) {
      const value = parseFloat(correction[2]);
      return { quantity: value, explicitZero: value === 0 };
    }
  }

  // Ignore price descriptors like "350 wale" without discarding later quantities.
  const cleanedPrefix = prefix.replace(
    /\d+(?:\.\d+)?\s*(?:(?:rupaye|rupaiye|rs)(?:\s+(?:wale|wala|wali|waale|waali|each))?|wale|wala|wali|waale|waali)\b|\d{3,}\s*each\b/gi,
    '',
  );
  const qtyRegex =
    /(\d+(?:\.\d+)?)\s*(kg|pcs|pc|pieces|piece)?\s*(?:ka|ke|ki|of|x|×|more)?(?:\s+the)?\s*$/i;
  const qtyMatch = qtyRegex.exec(cleanedPrefix);
  if (qtyMatch) {
    const value = parseFloat(qtyMatch[1]);
    if (Number.isFinite(value) && value >= 0 && value <= 1000) {
      return { quantity: value, explicitZero: value === 0 };
    }
  }

  // Fallback: check immediate trailing quantity like "cotton 0.25 kg", "tote: 3" or "pouch x 2"
  let suffix = normalizedText.slice(matchEnd, Math.min(normalizedText.length, matchEnd + 28));
  if (isEditIntent) suffix = suffix.replace(/^(?:\s+(?:ko|quantity))*(?:\s+to\b)?/i, '');
  const trailingMatch = /^(?:\s*[:=×–—-]\s*|\s+(?:x\s*)?)(\d+(?:\.\d+)?)\s*(kg|pcs|pc|pieces|piece)?\b(?!\s*(?<=\d{3}\s*)each|\s*(?:wale|wala|wali|waale|waali|rupaye|rupaiye|rs|de\s+diye|diye|paid|cash))/i.exec(
    suffix,
  );
  if (trailingMatch) {
    const value = parseFloat(trailingMatch[1]);
    if (Number.isFinite(value) && value >= 0 && value <= 1000) {
      return { quantity: value, explicitZero: value === 0 };
    }
  }

  return { quantity: 1, explicitZero: false };
}

function detectPaymentStatus(
  normalizedText: string,
  totalPaise: number,
): { paymentStatus: PaymentStatus; paidPaise: number; baakiPaise: number } {
  const futureBaaki =
    /\b(shaam\s+ko|kal\s+(?:dungi|dunga|kar)|baad\s+mein|udhaar|baaki|kar\s+dungi|kar\s+dunga|de\s+dungi|de\s+dunga|not\s+(?:yet\s+)?(?:been\s+)?paid|(?:has|have)n['’]?t\s+paid|will\s+(?:be\s+)?(?:pay|paid)|pay\s+later|paid\s+later|payment\s+(?:pending|later)|paid\s+nahi)\b/i.test(
      normalizedText,
    );
  const completedPaid =
    /\b(upi\s+kar\s+diye|kar\s+diye|kar\s+diya|bhej\s+diye|bhej\s+diya|de\s+diye|de\s+diya|abhi\s+pay|paid|mil\s+gaye|payment\s+ho\s+gaya|upi\s+ho\s+gaya|pay\s+ho\s+gaya|payment\s+done|upi\s+done)\b/i.test(
      normalizedText,
    );

  // Explicit partial payment like "500 de diye", "500 rupaye diye", "200 cash diye", "300 paid"
  const partialMatch =
    /\b(\d+(?:\.\d+)?)\s*(?:rs\.?|rupaye|rupaiye)?\s*(?:abhi\s+)?(?:(?:de|kar|cash)\s+(?:diye|diya)|diye|diya|paid|cash)\b/i.exec(
      normalizedText,
    ) ??
    // English word order: "paid 500 rupees", "paid 500."
    /\bpaid\s+(\d+(?:\.\d+)?\s*(?=rupaye\b)|\d{2,}(?=\s*(?:[.!]|$)))/i.exec(normalizedText);
  if (partialMatch && !/\b(?:wale|wali|waale|rupaye\s+wala)\b/i.test(partialMatch[0])) {
    const paidRupees = parseFloat(partialMatch[1]);
    if (Number.isFinite(paidRupees) && paidRupees > 0) {
      const settled = clampPayment(totalPaise, Math.round(paidRupees * 100));
      return {
        paymentStatus: settled.paymentStatus,
        paidPaise: settled.paidPaise,
        baakiPaise: settled.baakiPaise,
      };
    }
  }

  if (completedPaid && !futureBaaki) {
    const settled = clampPayment(totalPaise, totalPaise);
    return {
      paymentStatus: settled.paymentStatus,
      paidPaise: settled.paidPaise,
      baakiPaise: settled.baakiPaise,
    };
  }

  const settled = clampPayment(totalPaise, 0);
  return {
    paymentStatus: settled.paymentStatus,
    paidPaise: settled.paidPaise,
    baakiPaise: settled.baakiPaise,
  };
}

function parseDraftSku(normalizedText: string): {
  proposal?: DraftSkuProposal;
  ambiguityFlags: string[];
} {
  const ambiguityFlags: string[] = [];
  let working = normalizedText
    .replace(
      /^.*?\b(?:naya\s+item\s+save\s+karo|naya\s+item|new\s+item|draft\s+sku|item\s+save\s+karo)\b[,:\s-]*/i,
      '',
    )
    .replace(
      /\b(?:(?:i\s+will|i['’]ll)\s+)?(?:add\s+(?:the\s+|a\s+)?)?photo\s+(?:baad\s+mein|later).*$/i,
      '',
    )
    .trim();

  // Extract price (e.g. "400 rupaye", "rs 400", "400/-", "650/kg")
  let pricePaise = 0;
  let unit: ItemUnit = 'pc';
  const priceMatch =
    /\b(?:rs\.?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rupaye|rupaiye|rs\.?|\/-))(?:\s*(?:\/|per\s+)?(kg|kilo))?\b/i.exec(
      working,
    );
  if (priceMatch) {
    const rupees = parseFloat(priceMatch[1] ?? priceMatch[2]);
    if (Number.isFinite(rupees) && rupees > 0) {
      pricePaise = Math.round(rupees * 100);
      if (priceMatch[3]) unit = 'kg';
      working = (
        working.slice(0, priceMatch.index) +
        ' ' +
        working.slice(priceMatch.index + priceMatch[0].length)
      ).trim();
    }
  } else {
    ambiguityFlags.push('Draft SKU price not recognized; defaulting to Rs 0.00');
  }

  // Extract stock & unit (e.g. "5 piece", "2 kg")
  let stock = 1;
  const stockMatch = /\b(\d+(?:\.\d+)?)\s*(piece|pieces|pcs|pc|kg|kilo)\b/i.exec(working);
  if (stockMatch) {
    stock = parseFloat(stockMatch[1]);
    unit = /kg|kilo/i.test(stockMatch[2]) ? 'kg' : 'pc';
    working = (
      working.slice(0, stockMatch.index) +
      ' ' +
      working.slice(stockMatch.index + stockMatch[0].length)
    ).trim();
  }

  const name = titleCase(
    working
      .replace(/[,.;]+/g, ' ')
      .replace(/\b(?:aur|ka|ke|ki|hai|save|karo)\b/gi, ' ')
      .replace(/\s+/g, ' '),
  );

  if (!name) {
    ambiguityFlags.push('Draft SKU name unclear');
    return { ambiguityFlags };
  }

  return {
    ambiguityFlags,
    proposal: {
      name,
      pricePaise,
      stock,
      unit,
    },
  };
}

function annotateMemorySegments(
  rawSegments: TranscriptSegment[],
  memoryMatches: MemoryMatch[],
): TranscriptSegment[] {
  if (memoryMatches.length === 0) return rawSegments;
  const result: TranscriptSegment[] = [];

  for (const seg of rawSegments) {
    if (seg.kind !== 'text') {
      result.push(seg);
      continue;
    }

    const matches: Array<{ start: number; end: number; match: MemoryMatch }> = [];
    for (const mem of memoryMatches) {
      const rx = new RegExp(escapeRegex(mem.phrase), 'gi');
      let m: RegExpExecArray | null;
      while ((m = rx.exec(seg.text)) !== null) {
        const span = { start: m.index, end: m.index + m[0].length };
        if (!matches.some((existing) => overlaps(existing, span))) {
          matches.push({ ...span, match: mem });
        }
      }
    }

    if (matches.length === 0) {
      result.push(seg);
      continue;
    }

    matches.sort((a, b) => a.start - b.start);
    let cursor = 0;
    for (const item of matches) {
      if (item.start > cursor) {
        result.push({ kind: 'text', text: seg.text.slice(cursor, item.start) });
      }
      result.push({
        kind: 'memory',
        text: seg.text.slice(item.start, item.end),
        resolvedLabel: item.match.itemName,
      });
      cursor = item.end;
    }
    if (cursor < seg.text.length) {
      result.push({ kind: 'text', text: seg.text.slice(cursor) });
    }
  }

  return result;
}

export function parseUtterance(
  rawText: string,
  catalog: CatalogItem[],
  memoryRules: ShopMemoryRule[],
  options?: { fallbackCustomerName?: string | null },
): ParsedUtterance {
  // Stage 1: Strip banter first
  const { cleanText, filteredBanter, rawSegments } = stripBanter(rawText);

  // Stage 2: Classify intent
  const intent = classifyIntent(cleanText, catalog, memoryRules);

  // Stage 3: Normalize Hinglish numbers & units
  const normalizedBase = normalizeHinglishNumbers(cleanText);
  const itemText = normalizeItemText(cleanText);
  const normalizedText =
    intent === 'order' ? resolveNegationsAndInlineCorrections(itemText) : itemText;

  const customerName = extractCustomerName(cleanText, options?.fallbackCustomerName);
  const ambiguityFlags: string[] = [];

  if (intent === 'cancel' || intent === 'undo') {
    return {
      raw_text: rawText,
      clean_text: cleanText,
      customer_name: customerName,
      items: [],
      filtered_banter: filteredBanter,
      memory_matches: [],
      payment_status: 'baaki',
      paid_amount: 0,
      baaki_amount: 0,
      total_amount: 0,
      intent,
      ambiguity_flags: ambiguityFlags,
      segments: rawSegments,
    };
  }

  if (intent === 'draft_sku') {
    const { proposal, ambiguityFlags: draftFlags } = parseDraftSku(normalizedBase);
    return {
      raw_text: rawText,
      clean_text: cleanText,
      customer_name: customerName,
      items: [],
      filtered_banter: filteredBanter,
      memory_matches: [],
      payment_status: 'baaki',
      paid_amount: 0,
      baaki_amount: 0,
      total_amount: 0,
      intent,
      ambiguity_flags: draftFlags,
      draft_sku: proposal,
      segments: rawSegments,
    };
  }

  // Stage 4: Match Shop Memory BEFORE catalog aliases
  const catalogById = new Map(catalog.map((item) => [item.id, item]));
  const consumedSpans: Span[] = [];
  const memoryMatches: MemoryMatch[] = [];
  const matchedLines: Array<{ pos: number; line: BillLineItem }> = [];
  const isEditIntent = intent === 'edit';
  const isRemoveEdit = isEditIntent && REMOVE_REGEX.test(cleanText);

  const sortedMemory = [...memoryRules].sort(
    (a, b) => b.phrase.length - a.phrase.length,
  );

  for (const rule of sortedMemory) {
    const catalogItem = catalogById.get(rule.itemId);
    if (!catalogItem) continue;

    const rx = new RegExp(aliasPattern(normalizeItemText(rule.phrase)), 'gi');
    let m: RegExpExecArray | null;
    while ((m = rx.exec(normalizedText)) !== null) {
      let endIdx = m.index + m[0].length;
      const span = { start: m.index, end: endIdx };
      if (consumedSpans.some((c) => overlaps(c, span))) continue;

      const tail = normalizedText.slice(endIdx);
      // "Meena ji ka regular pouch" names the remembered item twice: count it once.
      const repeatedName = [catalogItem.name, ...catalogItem.aliases]
        .sort((a, b) => b.length - a.length)
        .map((alias) => new RegExp(`^\\s+${aliasPattern(alias)}`, 'i').exec(tail))
        .find(Boolean);
      if (repeatedName) endIdx += repeatedName[0].length;
      const trailingDescriptor = /^\s+(?:wala|wali|waala|waali)\s+([a-z0-9-]+)/i.exec(tail);
      if (trailingDescriptor) {
        const trailingWord = trailingDescriptor[1].toLowerCase();
        const matchesSameItem =
          catalogItem.aliases.some((a) => a.toLowerCase().includes(trailingWord)) ||
          catalogItem.name.toLowerCase().includes(trailingWord);
        if (matchesSameItem) {
          endIdx += trailingDescriptor[0].length;
        }
      }

      consumedSpans.push({ start: m.index, end: endIdx });
      memoryMatches.push({
        phrase: rule.phrase,
        itemId: catalogItem.id,
        itemName: catalogItem.name,
      });

      const { quantity, explicitZero } = extractQuantityForMatch(
        normalizedText,
        m.index,
        endIdx,
        isEditIntent,
      );

      if (explicitZero && !isEditIntent) {
        ambiguityFlags.push(`Ignored zero quantity for ${catalogItem.name}`);
        continue;
      }

      matchedLines.push({
        pos: m.index,
        line: {
          id: `line-${catalogItem.id}-${matchedLines.length + 1}`,
          itemId: catalogItem.id,
          name: catalogItem.name,
          quantity: isRemoveEdit ? 0 : quantity,
          unit: catalogItem.unit,
          unitPricePaise: catalogItem.pricePaise,
          lineTotalPaise: isRemoveEdit
            ? 0
            : computeLineTotalPaise(quantity, catalogItem.pricePaise),
          outOfStock: false,
          matchedViaMemory: true,
          memoryPhrase: rule.phrase,
          removeRequested: isRemoveEdit,
        },
      });
    }
  }

  // Longest-alias-first catalog matching on unconsumed spans
  const aliasCandidates: Array<{ alias: string; item: CatalogItem }> = [];
  for (const item of catalog) {
    const uniqueAliases = new Set([
      item.name.toLowerCase(),
      ...item.aliases.map((a) => a.toLowerCase()),
    ]);
    for (const alias of uniqueAliases) {
      aliasCandidates.push({ alias, item });
    }
  }
  aliasCandidates.sort((a, b) => b.alias.length - a.alias.length);

  for (const { alias, item } of aliasCandidates) {
    const rx = new RegExp(aliasPattern(alias), 'gi');
    let m: RegExpExecArray | null;
    while ((m = rx.exec(normalizedText)) !== null) {
      const span = { start: m.index, end: m.index + m[0].length };
      if (consumedSpans.some((c) => overlaps(c, span))) continue;

      consumedSpans.push(span);
      const { quantity, explicitZero } = extractQuantityForMatch(
        normalizedText,
        m.index,
        span.end,
        isEditIntent,
      );

      if (explicitZero && !isEditIntent) {
        ambiguityFlags.push(`Ignored zero quantity for ${item.name}`);
        continue;
      }

      matchedLines.push({
        pos: m.index,
        line: {
          id: `line-${item.id}-${matchedLines.length + 1}`,
          itemId: item.id,
          name: item.name,
          quantity: isRemoveEdit ? 0 : quantity,
          unit: item.unit,
          unitPricePaise: item.pricePaise,
          lineTotalPaise: isRemoveEdit
            ? 0
            : computeLineTotalPaise(quantity, item.pricePaise),
          outOfStock: false,
          matchedViaMemory: false,
          removeRequested: isRemoveEdit,
        },
      });
    }
  }

  // Merge duplicate item matches in order of appearance
  matchedLines.sort((a, b) => a.pos - b.pos);
  const mergedByItemId = new Map<string, BillLineItem>();
  for (const { line } of matchedLines) {
    const existing = mergedByItemId.get(line.itemId);
    if (existing) {
      const nextQty = Math.round((existing.quantity + line.quantity) * 100) / 100;
      mergedByItemId.set(line.itemId, {
        ...existing,
        quantity: nextQty,
        lineTotalPaise: computeLineTotalPaise(nextQty, existing.unitPricePaise),
        matchedViaMemory: existing.matchedViaMemory || line.matchedViaMemory,
        memoryPhrase: existing.memoryPhrase ?? line.memoryPhrase,
        removeRequested: existing.removeRequested || line.removeRequested,
      });
    } else {
      mergedByItemId.set(line.itemId, line);
    }
  }

  const items = Array.from(mergedByItemId.values());
  const segments = annotateMemorySegments(rawSegments, memoryMatches);

  if (intent === 'query') {
    return {
      raw_text: rawText,
      clean_text: cleanText,
      customer_name: customerName,
      items,
      filtered_banter: filteredBanter,
      memory_matches: memoryMatches,
      payment_status: 'baaki',
      paid_amount: 0,
      baaki_amount: 0,
      total_amount: 0,
      intent,
      ambiguity_flags: ambiguityFlags,
      segments,
    };
  }

  if (items.length === 0 && ambiguityFlags.length === 0) {
    ambiguityFlags.push('No matching catalog or Shop Memory item found');
  }

  const totalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const addToBill =
    intent === 'order' && ADD_REGEX.test(cleanText) && !NEW_BILL_REGEX.test(cleanText);
  const payment = detectPaymentStatus(normalizedText, totalPaise);

  return {
    raw_text: rawText,
    clean_text: cleanText,
    customer_name: customerName,
    items,
    filtered_banter: filteredBanter,
    memory_matches: memoryMatches,
    payment_status: payment.paymentStatus,
    paid_amount: payment.paidPaise,
    baaki_amount: payment.baakiPaise,
    total_amount: totalPaise,
    intent,
    add_to_bill: addToBill,
    ambiguity_flags: ambiguityFlags,
    segments,
  };
}
