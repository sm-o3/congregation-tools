export type MwbLanguage = "E" | "TL" | "ML" | "KA" | "TU" | "HI";

export interface MwbPart {
  part_number: number | null;
  title: string;
  duration_minutes: number | null;
  needs_assistant: boolean;
  notes: string;
}

export interface MwbSection {
  title: string;
  parts: MwbPart[];
}

export interface MwbWeek {
  document_id: number;
  week_title: string;
  bible_reading: string;
  songs: {
    opening: number | null;
    middle: number | null;
    closing: number | null;
  };
  opening_comments_minutes: number | null;
  concluding_comments_minutes: number | null;
  sections: {
    treasures: MwbSection;
    ministry: MwbSection;
    living: MwbSection;
  };
}

export interface MwbIssue {
  language: MwbLanguage;
  year: number;
  issue_month: number;
  issue_tag: number;
  title: string;
  last_updated: string;
  weeks: MwbWeek[];
}

export interface MwbIndex {
  issues: Array<{
    year: number;
    issue_month: number;
    languages: MwbLanguage[];
  }>;
}

const CACHE_PREFIX = "mwb_schedule_v3";

// Clear stale v1/v2 cache keys if present
try {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && (k.startsWith("mwb_schedule_v1:") || k.startsWith("mwb_schedule_v2:"))) {
      localStorage.removeItem(k);
    }
  }
} catch {
  // Ignore storage access errors
}

/** Map any calendar month (1-12) to its bimonthly MWB start month (1, 3, 5, 7, 9, 11). */
export function getBimonthlyIssueMonth(month: number): number {
  if (month < 1 || month > 12) {
    throw new RangeError(`Month must be 1-12, got ${month}`);
  }
  return Math.floor((month - 1) / 2) * 2 + 1;
}

function getCacheKey(year: number, issueMonth: number, lang: MwbLanguage): string {
  return `${CACHE_PREFIX}:${year}:${String(issueMonth).padStart(2, "0")}:${lang}`;
}

function readLocalCache(key: string): MwbIssue | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as MwbIssue) : null;
  } catch {
    return null;
  }
}

function writeLocalCache(key: string, issue: MwbIssue): void {
  try {
    localStorage.setItem(key, JSON.stringify(issue));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/** Fetch the list of available MWB issues hosted on Firebase Hosting. */
export async function getMwbIndex(basePath = "/api/mwb"): Promise<MwbIndex> {
  const res = await fetch(`${basePath}/index.json`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load MWB index (${res.status})`);
  }
  return (await res.json()) as MwbIndex;
}

/**
 * Load the MWB schedule for a given year, calendar month (1-12), and language.
 * Uses localStorage as a fast cache and refreshes from Firebase Hosting in the background
 * if `forceRefresh` is true or no cached copy exists.
 */
export async function getMwbSchedule(
  year: number,
  month: number,
  lang: MwbLanguage = "E",
  options: { basePath?: string; forceRefresh?: boolean } = {}
): Promise<MwbIssue> {
  const basePath = options.basePath ?? "/api/mwb";
  const issueMonth = getBimonthlyIssueMonth(month);
  const mm = String(issueMonth).padStart(2, "0");
  const cacheKey = getCacheKey(year, issueMonth, lang);

  if (!options.forceRefresh) {
    const cached = readLocalCache(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const url = options.forceRefresh
    ? `${basePath}/${year}/${mm}/${lang}.json?t=${Date.now()}`
    : `${basePath}/${year}/${mm}/${lang}.json`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const fallback = readLocalCache(cacheKey);
    if (fallback) {
      return fallback;
    }
    throw new Error(`MWB schedule not found at ${url} (${res.status})`);
  }

  const issue = (await res.json()) as MwbIssue;
  writeLocalCache(cacheKey, issue);
  return issue;
}
