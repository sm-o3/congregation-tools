#!/usr/bin/env -S node --experimental-strip-types
/**
 * Single-file TypeScript CLI to fetch, decrypt, and parse JW.org MWB weekly schedules
 * (English & Tamil) into static JSON for Firebase Hosting, without catalog.db.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import * as cheerio from "cheerio";
import JSZip from "jszip";
import initSqlJs from "sql.js";

type MwbLanguage = "E" | "TL" | "ML" | "KA" | "TU" | "HI";

interface IssueMeta {
  language: MwbLanguage;
  year: number;
  issueMonth: number;
  issueYm: string;
  issueTag: number;
  title: string;
  lastUpdated: string;
  jwpubUrl: string;
}

const IV_SALT = Buffer.from([
  17, 203, 181, 88, 126, 50, 132, 109, 76, 38, 121, 12, 99, 61, 162, 137,
  246, 111, 229, 132, 42, 58, 88, 92, 225, 188, 58, 41, 74, 245, 173, 167,
]);

const SECTION_CLASSES: Record<string, "treasures" | "ministry" | "living"> = {
  "du-color--teal-700": "treasures",
  "du-color--gold-700": "ministry",
  "du-color--maroon-600": "living",
};

const BIMONTHLY_START_MONTHS = [1, 3, 5, 7, 9, 11];
const DURATION_RE = /\((\d+)\s*(?:min\.|நிமி\.|മിനി\.|ನಿಮಿಷ|నిమి\.|मि\.)\)/;
const PART_TITLE_RE = /^(\d+)\.\s*(.+)$/;
const SONG_RE = /(?:Song|பாட்டு|ഗീതം|ಗೀತೆ|పాట|गीत)\s+(\d+)/;

function normalizeIssueMonth(month: number): number {
  return Math.floor((month - 1) / 2) * 2 + 1;
}

function deriveKeyIv(keyStr: string): { key: Buffer; iv: Buffer } {
  const digest = crypto.createHash("sha256").update(keyStr, "utf8").digest();
  const key = Buffer.alloc(16);
  const iv = Buffer.alloc(16);
  for (let i = 0; i < 16; i++) {
    key[i] = IV_SALT[i] ^ digest[i];
    iv[i] = IV_SALT[16 + i] ^ digest[16 + i];
  }
  return { key, iv };
}

function decryptBlob(blob: Uint8Array, keyStr: string): string {
  const { key, iv } = deriveKeyIv(keyStr);
  const decipher = crypto.createDecipheriv("aes-128-cbc", key, iv);
  const decrypted = Buffer.concat([decipher.update(blob), decipher.final()]);
  return zlib.inflateSync(decrypted).toString("utf8");
}

function getPubKey(manifest: Record<string, unknown>): string {
  const pub = (manifest.publication ?? {}) as Record<string, unknown>;
  const language = String(pub.language ?? "");
  const symbol = String(pub.symbol ?? "");
  const year = String(pub.year ?? "");
  const issueId = Number(pub.issueId ?? 0);
  const issueNumber = Number(pub.issueNumber ?? 0);
  return issueNumber !== 0 ? `${language}_${symbol}_${year}_${issueId}` : `${language}_${symbol}_${year}`;
}

async function fetchIssueMeta(lang: MwbLanguage, year: number, month: number): Promise<IssueMeta | null> {
  const issueMonth = normalizeIssueMonth(month);
  const issueYm = `${year}${String(issueMonth).padStart(2, "0")}`;
  const url =
    `https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS` +
    `?output=json&pub=mwb&issue=${issueYm}&fileformat=JWPUB&langwritten=${lang}`;

  const res = await fetch(url, { headers: { "User-Agent": "mwb-sync/1.0" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`pub-media API failed (${res.status}) for ${lang} ${issueYm}`);

  const data = (await res.json()) as Record<string, unknown>;
  const filesRoot = (data.files ?? {}) as Record<string, Record<string, Array<Record<string, unknown>>>>;
  const jwpubList = filesRoot[lang]?.JWPUB ?? [];
  if (jwpubList.length === 0) return null;

  const fileObj = (jwpubList[0].file ?? {}) as Record<string, unknown>;
  const jwpubUrl = String(fileObj.url ?? "");
  if (!jwpubUrl) return null;

  return {
    language: lang,
    year,
    issueMonth,
    issueYm,
    issueTag: Number(`${issueYm}00`),
    title: String(data.formattedDate || data.pubName || ""),
    lastUpdated: String(fileObj.modifiedDatetime || fileObj.checksum || jwpubUrl),
    jwpubUrl,
  };
}

function cleanText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function extractSongNumber(text: string): number | null {
  const m = text.match(SONG_RE) ?? text.match(/\b(\d+)\b/);
  return m ? Number(m[1]) : null;
}

function extractDuration(text: string): number | null {
  const m = text.match(DURATION_RE);
  return m ? Number(m[1]) : null;
}

function parseWeekHtml(html: string, docId: number) {
  const $ = cheerio.load(html);
  const weekTitle = cleanText($("h1").first().text());
  const bibleReading = cleanText($("header h2").first().text());

  const body = $("div.bodyTxt").length > 0 ? $("div.bodyTxt") : $.root();
  const musicHeadings = body.find("h3.dc-icon--music");

  let openingSong: number | null = null;
  let openingCommentsMinutes: number | null = null;
  let middleSong: number | null = null;
  let closingSong: number | null = null;
  let concludingCommentsMinutes: number | null = null;

  if (musicHeadings.length >= 1) {
    const openText = cleanText(musicHeadings.eq(0).text());
    openingSong = extractSongNumber(openText);
    openingCommentsMinutes = extractDuration(openText);
  }
  if (musicHeadings.length >= 2) {
    middleSong = extractSongNumber(cleanText(musicHeadings.eq(1).text()));
  }

  const allH3 = body.find("h3").toArray().reverse();
  for (const el of allH3) {
    const $el = $(el);
    if ($el.hasClass("du-borderStyle-top--solid") && !$el.hasClass("dc-icon--music")) {
      const closeText = cleanText($el.text());
      closingSong = extractSongNumber(closeText);
      concludingCommentsMinutes = extractDuration(closeText);
      break;
    }
  }

  // Fallback for 2027+ HTML layout where songs/comments are in <p> or plain <h3> elements
  const songElements = body
    .find("p, h3")
    .toArray()
    .map((el) => cleanText($(el).text()))
    .filter((txt) => SONG_RE.test(txt));

  if (openingSong === null && songElements.length >= 1) {
    openingSong = extractSongNumber(songElements[0]);
  }
  if (middleSong === null && songElements.length >= 2) {
    middleSong = extractSongNumber(songElements[1]);
  }
  if (closingSong === null && songElements.length >= 3) {
    closingSong = extractSongNumber(songElements[songElements.length - 1]);
  }

  if (openingCommentsMinutes === null) {
    for (const el of body.find("p, h3").toArray()) {
      const txt = cleanText($(el).text());
      if (/ஆரம்பக் குறிப்புகள்|Opening Comments/i.test(txt)) {
        openingCommentsMinutes = extractDuration(txt);
        if (openingCommentsMinutes !== null) break;
      }
    }
  }

  if (concludingCommentsMinutes === null) {
    for (const el of body.find("p, h3").toArray()) {
      const txt = cleanText($(el).text());
      if (/முடிவான குறிப்புகள்|Concluding Comments/i.test(txt)) {
        concludingCommentsMinutes = extractDuration(txt);
        if (concludingCommentsMinutes !== null) break;
      }
    }
  }

  const sections = {
    treasures: { title: "", parts: [] as Array<Record<string, unknown>> },
    ministry: { title: "", parts: [] as Array<Record<string, unknown>> },
    living: { title: "", parts: [] as Array<Record<string, unknown>> },
  };

  for (const el of body.find("h2, h3").toArray()) {
    const $el = $(el);
    const sectionKey = Object.entries(SECTION_CLASSES).find(([cls]) => $el.hasClass(cls))?.[1];
    if (!sectionKey) continue;

    const text = cleanText($el.text());
    if (el.tagName.toLowerCase() === "h2") {
      sections[sectionKey].title = text;
      continue;
    }

    const match = text.match(PART_TITLE_RE);
    const partNumber = match ? Number(match[1]) : null;
    const partTitle = match ? match[2].trim() : text;

    const sibling = $el.next();
    let durationMinutes: number | null = null;
    let notes = "";
    if (sibling.length > 0) {
      sibling.find("div.gen-field").remove();
      const fullText = cleanText(sibling.text());
      durationMinutes = extractDuration(fullText);
      notes = cleanText(fullText.replace(DURATION_RE, ""));
    }

    sections[sectionKey].parts.push({
      part_number: partNumber,
      title: partTitle,
      duration_minutes: durationMinutes,
      needs_assistant: sectionKey === "ministry",
      notes,
    });
  }

  return {
    document_id: docId,
    week_title: weekTitle,
    bible_reading: bibleReading,
    songs: {
      opening: openingSong,
      middle: middleSong,
      closing: closingSong,
    },
    opening_comments_minutes: openingCommentsMinutes,
    concluding_comments_minutes: concludingCommentsMinutes,
    sections,
  };
}

async function syncIssue(
  SQL: Awaited<ReturnType<typeof initSqlJs>>,
  issue: IssueMeta,
  outDir: string
): Promise<void> {
  const mm = String(issue.issueMonth).padStart(2, "0");
  const outPath = path.join(outDir, String(issue.year), mm, `${issue.language}.json`);

  if (fs.existsSync(outPath)) {
    const existing = JSON.parse(fs.readFileSync(outPath, "utf8")) as { last_updated?: string };
    if (existing.last_updated === issue.lastUpdated) {
      console.log(`[skip] ${issue.year}/${mm}/${issue.language}.json is up to date`);
      return;
    }
  }

  console.log(`[fetch] ${issue.jwpubUrl}`);
  const res = await fetch(issue.jwpubUrl, { headers: { "User-Agent": "mwb-sync/1.0" } });
  if (!res.ok) throw new Error(`Failed to download ${issue.jwpubUrl} (${res.status})`);
  const jwpubBuf = Buffer.from(await res.arrayBuffer());

  const outerZip = await JSZip.loadAsync(jwpubBuf);
  const manifestRaw = await outerZip.file("manifest.json")?.async("string");
  const contentsBuf = await outerZip.file("contents")?.async("uint8array");
  if (!manifestRaw || !contentsBuf) throw new Error("Invalid .jwpub archive");

  const manifest = JSON.parse(manifestRaw) as Record<string, unknown>;
  const pub = (manifest.publication ?? {}) as Record<string, unknown>;
  const dbFilename = String(pub.fileName ?? "publication.db");
  const keyStr = getPubKey(manifest);

  const innerZip = await JSZip.loadAsync(contentsBuf);
  const dbBytes = await innerZip.file(dbFilename)?.async("uint8array");
  if (!dbBytes) throw new Error(`Missing ${dbFilename} inside .jwpub`);

  const db = new SQL.Database(dbBytes);
  const stmt = db.prepare("SELECT DocumentId, Content FROM Document WHERE Class = '106' ORDER BY DocumentId");
  const weeks: Array<ReturnType<typeof parseWeekHtml>> = [];

  while (stmt.step()) {
    const row = stmt.get();
    const docId = Number(row[0]);
    const contentBlob = row[1];
    let html = "";
    if (contentBlob instanceof Uint8Array) {
      try {
        html = decryptBlob(contentBlob, keyStr);
      } catch {
        html = Buffer.from(contentBlob).toString("utf8");
      }
    } else if (typeof contentBlob === "string") {
      html = contentBlob;
    }
    weeks.push(parseWeekHtml(html, docId));
  }
  stmt.free();
  db.close();

  const payload = {
    language: issue.language,
    year: issue.year,
    issue_month: issue.issueMonth,
    issue_tag: issue.issueTag,
    title: issue.title,
    last_updated: issue.lastUpdated,
    weeks,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`[wrote] ${outPath} (${weeks.length} weeks)`);
}

function writeIndex(outDir: string): void {
  const entries: Array<{ year: number; issue_month: number; languages: string[] }> = [];
  if (fs.existsSync(outDir)) {
    for (const yearDir of fs.readdirSync(outDir).sort()) {
      const yearPath = path.join(outDir, yearDir);
      if (!/^\d+$/.test(yearDir) || !fs.statSync(yearPath).isDirectory()) continue;
      for (const monthDir of fs.readdirSync(yearPath).sort()) {
        const monthPath = path.join(yearPath, monthDir);
        if (!fs.statSync(monthPath).isDirectory()) continue;
        const langs = fs
          .readdirSync(monthPath)
          .filter((f) => f.endsWith(".json"))
          .map((f) => path.basename(f, ".json"))
          .sort();
        if (langs.length > 0) {
          entries.push({ year: Number(yearDir), issue_month: Number(monthDir), languages: langs });
        }
      }
    }
  }
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify({ issues: entries }, null, 2), "utf8");
}

function parseArgs(argv: string[]) {
  let year = new Date().getFullYear();
  let month: number | null = null;
  let langs: MwbLanguage[] = ["TL"];
  let outDir = "public/api/mwb";

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--year" && argv[i + 1]) year = Number(argv[++i]);
    else if (arg === "--month" && argv[i + 1]) month = Number(argv[++i]);
    else if (arg === "--out-dir" && argv[i + 1]) outDir = argv[++i];
    else if (arg === "--langs" && argv[i + 1]) {
      const parsed: MwbLanguage[] = [];
      while (argv[i + 1] && !argv[i + 1].startsWith("--")) {
        const val = argv[++i];
        if (["E", "TL", "ML", "KA", "TU", "HI"].includes(val)) parsed.push(val as MwbLanguage);
      }
      if (parsed.length > 0) langs = parsed;
    }
  }
  return { year, month, langs, outDir };
}

async function main() {
  const { year, month, langs, outDir } = parseArgs(process.argv.slice(2));
  const SQL = await initSqlJs();
  const months = month !== null ? [normalizeIssueMonth(month)] : BIMONTHLY_START_MONTHS;

  for (const lang of langs) {
    for (const m of months) {
      const issue = await fetchIssueMeta(lang, year, m);
      if (!issue) {
        console.log(`[warn] No MWB issue found for lang=${lang} year=${year} month=${m}`);
        continue;
      }
      await syncIssue(SQL, issue, outDir);
    }
  }

  writeIndex(outDir);
  console.log(`[done] Index updated at ${path.join(outDir, "index.json")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
