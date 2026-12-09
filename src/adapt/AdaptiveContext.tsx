"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useT } from "@/i18n/context";
import {
  clearSessionStorage,
  emptySession,
  loadSession,
  recordAccordionOpen,
  recordArticleOpen,
  recordDetailExpand,
  undoAdaptation,
  type SessionState,
} from "./session";
import {
  createDefaultUserModel,
  setExplicitAttr,
  type AdaptiveUserModel,
} from "./userModel";

const MODEL_KEY = "higlesira-adapt-model";

interface AdaptiveContextValue {
  userModel: AdaptiveUserModel;
  setUserModel: (next: AdaptiveUserModel) => void;
  updateExplicit: <K extends keyof AdaptiveUserModel>(
    key: K,
    value: AdaptiveUserModel[K]["value"]
  ) => void;
  session: SessionState;
  trackArticle: (article: number, chapter: string | null) => void;
  trackAccordion: (id: string) => void;
  trackDetailExpand: () => void;
  trackEvent: (
    type: SessionState["events"][number]["type"],
    detail: string
  ) => void;
  undo: (adaptationKey: string) => void;
  clearAllSession: () => void;
  exportTraceJson: () => string;
}

const AdaptiveContext = createContext<AdaptiveContextValue | null>(null);

export function AdaptiveProvider({ children }: { children: ReactNode }) {
  const { lang } = useT();
  const [userModel, setUserModelState] = useState<AdaptiveUserModel>(() =>
    createDefaultUserModel(lang)
  );
  const [session, setSession] = useState<SessionState>(() => emptySession());

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setSession(loadSession());
      try {
        const raw = window.sessionStorage.getItem(MODEL_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AdaptiveUserModel;
          if (parsed?.role && parsed?.work_type) {
            setUserModelState(parsed);
          }
        }
      } catch {
        // ignore
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const setUserModel = useCallback((next: AdaptiveUserModel) => {
    setUserModelState(next);
    try {
      window.sessionStorage.setItem(MODEL_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const updateExplicit = useCallback(
    <K extends keyof AdaptiveUserModel>(
      key: K,
      value: AdaptiveUserModel[K]["value"]
    ) => {
      setUserModelState((prev) => {
        const next = setExplicitAttr(prev, key, value);
        try {
          window.sessionStorage.setItem(MODEL_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const trackArticle = useCallback((article: number, chapter: string | null) => {
    setSession((prev) => recordArticleOpen(prev, article, chapter));
  }, []);

  const trackAccordion = useCallback((id: string) => {
    setSession((prev) => recordAccordionOpen(prev, id));
  }, []);

  const trackDetailExpand = useCallback(() => {
    setSession((prev) => recordDetailExpand(prev));
  }, []);

  const trackEvent = useCallback(
    (type: SessionState["events"][number]["type"], detail: string) => {
      setSession((prev) => {
        const next: SessionState = {
          ...prev,
          events: [
            ...prev.events,
            { ts: new Date().toISOString(), type, detail },
          ],
        };
        try {
          window.sessionStorage.setItem(
            "higlesira-adapt-session",
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const undo = useCallback((adaptationKey: string) => {
    setSession((prev) => undoAdaptation(prev, adaptationKey));
  }, []);

  const clearAllSession = useCallback(() => {
    const clean = clearSessionStorage();
    setSession(clean);
    const freshModel = createDefaultUserModel(lang);
    setUserModelState(freshModel);
    try {
      window.sessionStorage.removeItem(MODEL_KEY);
    } catch {
      // ignore
    }
  }, [lang]);

  const exportTraceJson = useCallback(() => {
    return JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        user_model: userModel,
        session,
      },
      null,
      2
    );
  }, [userModel, session]);

  return (
    <AdaptiveContext.Provider
      value={{
        userModel: {
          ...userModel,
          language: {
            value: lang,
            source:
              userModel.language.source === "stated by user"
                ? "stated by user"
                : "default",
            confidence: 1.0,
          },
        },
        setUserModel,
        updateExplicit,
        session,
        trackArticle,
        trackAccordion,
        trackDetailExpand,
        trackEvent,
        undo,
        clearAllSession,
        exportTraceJson,
      }}
    >
      {children}
    </AdaptiveContext.Provider>
  );
}

export function useAdaptive() {
  const ctx = useContext(AdaptiveContext);
  if (!ctx) {
    throw new Error("useAdaptive must be used within an AdaptiveProvider");
  }
  return ctx;
}
