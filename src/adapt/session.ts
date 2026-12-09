export interface AdaptationEvent {
  ts: string;
  type:
    | "article_opened"
    | "accordion_opened"
    | "lookup_query"
    | "detail_expanded"
    | "screening_applied"
    | "followup_applied"
    | "profile_edited"
    | "adaptation_undone"
    | "session_cleared";
  detail: string;
}

export interface SessionState {
  openedArticles: { article: number; chapter: string | null; ts: number }[];
  openedAccordions: Record<string, number>;
  lookups: string[];
  detailExpands: number;
  undoneAdaptations: string[];
  events: AdaptationEvent[];
}

const SESSION_KEY = "higlesira-adapt-session";

export function emptySession(): SessionState {
  return {
    openedArticles: [],
    openedAccordions: {},
    lookups: [],
    detailExpands: 0,
    undoneAdaptations: [],
    events: [],
  };
}

export function loadSession(): SessionState {
  if (typeof window === "undefined") return emptySession();
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return emptySession();
    const parsed = JSON.parse(raw) as Partial<SessionState>;
    return {
      openedArticles: Array.isArray(parsed.openedArticles)
        ? parsed.openedArticles
        : [],
      openedAccordions: parsed.openedAccordions ?? {},
      lookups: Array.isArray(parsed.lookups) ? parsed.lookups : [],
      detailExpands:
        typeof parsed.detailExpands === "number" ? parsed.detailExpands : 0,
      undoneAdaptations: Array.isArray(parsed.undoneAdaptations)
        ? parsed.undoneAdaptations
        : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
    };
  } catch {
    return emptySession();
  }
}

export function saveSession(state: SessionState): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function clearSessionStorage(): SessionState {
  const clean = emptySession();
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }
  return clean;
}

export function recordArticleOpen(
  state: SessionState,
  article: number,
  chapter: string | null
): SessionState {
  const next: SessionState = {
    ...state,
    openedArticles: [
      ...state.openedArticles,
      { article, chapter, ts: Date.now() },
    ],
    events: [
      ...state.events,
      {
        ts: new Date().toISOString(),
        type: "article_opened",
        detail: `Art. ${article}`,
      },
    ],
  };
  saveSession(next);
  return next;
}

export function recordAccordionOpen(
  state: SessionState,
  id: string
): SessionState {
  const next: SessionState = {
    ...state,
    openedAccordions: {
      ...state.openedAccordions,
      [id]: (state.openedAccordions[id] ?? 0) + 1,
    },
    events: [
      ...state.events,
      {
        ts: new Date().toISOString(),
        type: "accordion_opened",
        detail: id,
      },
    ],
  };
  saveSession(next);
  return next;
}

export function recordDetailExpand(state: SessionState): SessionState {
  const next: SessionState = {
    ...state,
    detailExpands: state.detailExpands + 1,
    events: [
      ...state.events,
      {
        ts: new Date().toISOString(),
        type: "detail_expanded",
        detail: `count=${state.detailExpands + 1}`,
      },
    ],
  };
  saveSession(next);
  return next;
}

export function undoAdaptation(
  state: SessionState,
  adaptationKey: string
): SessionState {
  const next: SessionState = {
    ...state,
    undoneAdaptations: state.undoneAdaptations.includes(adaptationKey)
      ? state.undoneAdaptations
      : [...state.undoneAdaptations, adaptationKey],
    events: [
      ...state.events,
      {
        ts: new Date().toISOString(),
        type: "adaptation_undone",
        detail: adaptationKey,
      },
    ],
  };
  saveSession(next);
  return next;
}

export function getAccordionOrder(
  baseIds: string[],
  state: SessionState
): { order: string[]; reordered: boolean } {
  if (state.undoneAdaptations.includes("reorder_accordions")) {
    return { order: baseIds, reordered: false };
  }
  const hasCounts = baseIds.some((id) => (state.openedAccordions[id] ?? 0) > 0);
  if (!hasCounts) return { order: baseIds, reordered: false };

  const sorted = [...baseIds].sort((a, b) => {
    const diff =
      (state.openedAccordions[b] ?? 0) - (state.openedAccordions[a] ?? 0);
    if (diff !== 0) return diff;
    return baseIds.indexOf(a) - baseIds.indexOf(b);
  });
  const changed = sorted.some((id, idx) => id !== baseIds[idx]);
  return { order: sorted, reordered: changed };
}

export function getRepeatedChapter(state: SessionState): string | null {
  if (state.undoneAdaptations.includes("chapter_suggestion")) return null;
  const counts = new Map<string, number>();
  for (const item of state.openedArticles) {
    if (!item.chapter) continue;
    counts.set(item.chapter, (counts.get(item.chapter) ?? 0) + 1);
  }
  for (const [ch, cnt] of counts.entries()) {
    if (cnt >= 2) return ch;
  }
  return null;
}

export function shouldAutoExpandDetail(state: SessionState): boolean {
  if (state.undoneAdaptations.includes("detail_level")) return false;
  return state.detailExpands >= 2;
}
