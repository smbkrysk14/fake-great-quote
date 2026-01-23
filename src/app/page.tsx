"use client";

import { useEffect, useRef, useState } from "react";


const CACHE_KEY = "fgq:quote-cache:v1";

type QuotePayload = {
  id: string;
  person: string;
  quote: string;
};

type QuoteCache = {
  date: string;
  payload: QuotePayload;
};

type Profile = {
  name: string;
  headline: string;
  bio: string[];
  achievements: string[];
  episode: string;
  styleTags: string[];
};

type ViewState = {
  loading: boolean;
  error: string | null;
  errorKind: "quota" | "other" | null;
  data: QuotePayload | null;
};

type ProfileState = {
  open: boolean;
  loading: boolean;
  error: string | null;
  data: Profile | null;
};

const getToday = () => {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" });
};

const isValidPayload = (value: unknown): value is QuotePayload => {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.person === "string" &&
    record.person.length > 0 &&
    typeof record.quote === "string" &&
    record.quote.length > 0
  );
};

export default function Home() {
  const [state, setState] = useState<ViewState>({
    loading: true,
    error: null,
    errorKind: null,
    data: null,
  });
  const [profileState, setProfileState] = useState<ProfileState>({
    open: false,
    loading: false,
    error: null,
    data: null,
  });
  const profileCacheRef = useRef<Record<string, Profile>>({});

  useEffect(() => {
    let active = true;

    const loadQuote = async () => {
      const today = getToday();
      const cached = localStorage.getItem(CACHE_KEY);

      if (cached) {
        try {
          const parsed = JSON.parse(cached) as QuoteCache;
          if (parsed?.date === today && isValidPayload(parsed.payload)) {
            if (active) {
              setState({
                loading: false,
                error: null,
                errorKind: null,
                data: parsed.payload,
              });
            }
            return;
          }
        } catch {
          // キャッシュ破損は無視して再取得
        }
      }

      if (active) {
        setState((prev) => ({ ...prev, loading: true, error: null }));
      }

      try {
        const response = await fetch("/api/quote", { cache: "no-store" });
        if (!response.ok) {
          const message =
            response.status === 429
              ? "本日の上限に達しました。"
              : "取得に失敗しました。";
          throw new Error(message);
        }
        const data = (await response.json()) as QuotePayload;
        if (!isValidPayload(data)) {
          throw new Error("Invalid payload");
        }
        const cache: QuoteCache = { date: today, payload: data };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
        if (active) {
          setState({ loading: false, error: null, errorKind: null, data });
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error ? error.message : "取得に失敗しました。";
          const errorKind =
            message === "本日の上限に達しました。" ? "quota" : "other";
          setState({ loading: false, error: message, errorKind, data: null });
        }
      }
    };

    loadQuote();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setProfileState({ open: false, loading: false, error: null, data: null });
  }, [state.data?.person]);

  const today = getToday();

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.badge}>Daily</div>
          <h1 style={styles.title}>今日の名言</h1>
          <p style={styles.subTitle}>
            架空の偉人が、それっぽく断言します。<span style={styles.muted}>（{today}）</span>
          </p>
        </header>

        <section style={styles.card}>
          {state.loading && (
            <div style={styles.skeletonWrap} aria-busy="true" aria-live="polite">
              <div style={{ ...styles.skeletonLine, width: "95%" }} />
              <div style={{ ...styles.skeletonLine, width: "72%" }} />
              <div style={{ ...styles.skeletonLine, width: "40%", marginTop: 18 }} />
              <p style={styles.loadingText}>
                生成中…
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  style={{ marginLeft: 6, verticalAlign: -2 }}
                >
                  <circle
                    cx="8"
                    cy="8"
                    r="6.5"
                    stroke="rgba(17, 24, 39, 0.2)"
                    strokeWidth="2"
                    fill="none"
                  />
                  <circle
                    cx="8"
                    cy="8"
                    r="6.5"
                    stroke="rgba(17, 24, 39, 0.6)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray="10 40"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 8 8"
                      to="360 8 8"
                      dur="0.9s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </svg>
              </p>
            </div>
          )}

          {state.error && (
            <div style={styles.errorBox} role="alert">
              <p style={styles.errorTitle}>
                {state.errorKind === "quota"
                  ? "本日の上限に達しました。"
                  : "うまく取得できませんでした"}
              </p>
              {state.errorKind !== "quota" && (
                <p style={styles.errorDesc}>{state.error}</p>
              )}
              <button
                style={styles.button}
                onClick={() => location.reload()}
              >
                再読み込み
              </button>
            </div>
          )}

          {state.data && (
            <div>
              <p style={styles.quote}>&ldquo;{state.data.quote}&rdquo;</p>
              <div style={styles.divider} />
              <p style={styles.person}>
                —{" "}
                <button
                  type="button"
                  style={styles.personButton}
                  onClick={async () => {
                    if (!state.data) return;
                    if (profileState.open) {
                      setProfileState((prev) => ({ ...prev, open: false }));
                      return;
                    }
                    const name = state.data.person;
                    const cachedProfile = profileCacheRef.current[name];
                    if (cachedProfile) {
                      setProfileState({
                        open: true,
                        loading: false,
                        error: null,
                        data: cachedProfile,
                      });
                      return;
                    }
                    setProfileState({
                      open: true,
                      loading: true,
                      error: null,
                      data: null,
                    });
                    try {
                      const response = await fetch(
                        `/api/person?name=${encodeURIComponent(name)}`,
                        { cache: "no-store" },
                      );
                      if (!response.ok) {
                        throw new Error("取得に失敗しました。");
                      }
                      const json = (await response.json()) as {
                        ok: boolean;
                        profile?: Profile;
                      };
                      if (!json.ok || !json.profile) {
                        throw new Error("取得に失敗しました。");
                      }
                      profileCacheRef.current[name] = json.profile;
                      setProfileState({
                        open: true,
                        loading: false,
                        error: null,
                        data: json.profile,
                      });
                    } catch (error) {
                      const message =
                        error instanceof Error
                          ? error.message
                          : "取得に失敗しました。";
                      setProfileState({
                        open: true,
                        loading: false,
                        error: message,
                        data: null,
                      });
                    }
                  }}
                >
                  {state.data.person}
                </button>
              </p>

              {profileState.open && (
                <section style={styles.profileCard}>
                  {profileState.loading && <p>読み込み中…</p>}
                  {profileState.error && <p>{profileState.error}</p>}
                  {profileState.data && (
                    <div style={styles.profileBody}>
                      <div>
                        <p style={styles.profileKicker}>Profile</p>
                        <h2 style={styles.profileName}>
                          {profileState.data.name}
                        </h2>
                        <p style={styles.profileHeadline}>
                          {profileState.data.headline}
                        </p>
                      </div>
                      <div>
                        <p style={styles.profileSection}>経歴</p>
                        <ul style={styles.profileList}>
                          {profileState.data.bio.map((item, index) => (
                            <li key={`bio-${index}`}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p style={styles.profileSection}>代表的な功績</p>
                        <ul style={styles.profileList}>
                          {profileState.data.achievements.map((item, index) => (
                            <li key={`ach-${index}`}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p style={styles.profileSection}>名言の背景</p>
                        <p style={styles.profileEpisode}>
                          {profileState.data.episode}
                        </p>
                      </div>
                      <div style={styles.profileTags}>
                        {profileState.data.styleTags.map((tag, index) => (
                          <span key={`tag-${index}`} style={styles.profileTag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div>
                        <button
                          type="button"
                          style={styles.profileClose}
                          onClick={() =>
                            setProfileState((prev) => ({
                              ...prev,
                              open: false,
                            }))
                          }
                        >
                          閉じる
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              <div style={styles.actions}>
                <button
                  style={styles.secondaryButton}
                  onClick={() => {
                    if (!state.data) return;
                    navigator.clipboard.writeText(`${state.data.quote}\n— ${state.data.person}`);
                  }}
                >
                  コピー
                </button>
                <button
                  style={styles.secondaryButton}
                  onClick={() => {
                    // 今日のキャッシュを消して再生成（デバッグ・遊び用）
                    localStorage.removeItem(CACHE_KEY);
                    location.reload();
                  }}
                >
                  もう一回
                </button>
              </div>

              <p style={styles.footnote}>
                ※「もう一回」はキャッシュを消して再生成します（普段は1日1回固定）。
              </p>
            </div>
          )}
        </section>

        <footer style={styles.footer}>
          <span style={styles.footerMuted}>Fake Great Quote</span>
        </footer>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "48px 20px",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji"',
    background:
      "radial-gradient(1200px 600px at 20% 0%, rgba(0,0,0,0.08), transparent 60%), radial-gradient(900px 500px at 100% 20%, rgba(0,0,0,0.06), transparent 55%), #fafafa",
    color: "#111827",
  },
  container: {
    maxWidth: 720,
    margin: "0 auto",
  },
  header: {
    marginBottom: 18,
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 10px",
    borderRadius: 999,
    background: "#111827",
    color: "white",
    fontSize: 12,
    letterSpacing: 0.3,
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    lineHeight: 1.2,
    margin: 0,
    letterSpacing: -0.4,
  },
  subTitle: {
    margin: "10px 0 0",
    fontSize: 14,
    color: "#374151",
  },
  muted: {
    color: "#6b7280",
  },
  card: {
    background: "white",
    borderRadius: 16,
    padding: "22px 20px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.06)",
    border: "1px solid rgba(17,24,39,0.08)",
  },
  quote: {
    fontSize: 20,
    fontWeight: 700,
    lineHeight: 1.6,
    margin: 0,
    letterSpacing: -0.2,
  },
  divider: {
    height: 1,
    background: "rgba(17,24,39,0.08)",
    margin: "18px 0 12px",
  },
  person: {
    margin: 0,
    fontSize: 14,
    color: "#374151",
    fontWeight: 600,
  },
  personButton: {
    appearance: "none",
    border: "none",
    background: "transparent",
    color: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    padding: 0,
    cursor: "pointer",
    textDecoration: "underline",
    textDecorationColor: "rgba(17, 24, 39, 0.3)",
    textUnderlineOffset: 3,
  },
  profileCard: {
    marginTop: 16,
    padding: "16px",
    borderRadius: 14,
    background: "#f9fafb",
    border: "1px solid rgba(17,24,39,0.08)",
  },
  profileBody: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  profileKicker: {
    margin: 0,
    fontSize: 12,
    color: "#6b7280",
  },
  profileName: {
    margin: "6px 0 0",
    fontSize: 20,
  },
  profileHeadline: {
    margin: "8px 0 0",
    color: "#374151",
  },
  profileSection: {
    margin: "0 0 6px",
    fontSize: 13,
    fontWeight: 600,
    color: "#111827",
  },
  profileList: {
    margin: 0,
    paddingLeft: 18,
  },
  profileEpisode: {
    margin: 0,
    color: "#374151",
  },
  profileTags: {
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
  },
  profileTag: {
    fontSize: 12,
    padding: "4px 10px",
    borderRadius: 999,
    background: "#ffffff",
    color: "#374151",
    border: "1px solid rgba(17,24,39,0.08)",
  },
  profileClose: {
    appearance: "none",
    border: "1px solid rgba(17,24,39,0.12)",
    background: "white",
    color: "#374151",
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
    cursor: "pointer",
  },
  actions: {
    display: "flex",
    gap: 10,
    marginTop: 14,
    flexWrap: "wrap",
  },
  button: {
    appearance: "none",
    border: "none",
    background: "#111827",
    color: "white",
    padding: "10px 12px",
    borderRadius: 10,
    fontSize: 14,
    cursor: "pointer",
  },
  secondaryButton: {
    appearance: "none",
    border: "1px solid rgba(17,24,39,0.12)",
    background: "#f9fafb",
    color: "#374151",
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
    cursor: "pointer",
  },
  footnote: {
    marginTop: 12,
    fontSize: 12,
    color: "#6b7280",
  },
  skeletonWrap: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 999,
    background: "linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6)",
    backgroundSize: "200% 100%",
    animation: "pulse 1.2s ease-in-out infinite",
  },
  loadingText: {
    marginTop: 6,
    fontSize: 13,
    color: "#6b7280",
  },
  errorBox: {
    padding: 12,
    borderRadius: 12,
    background: "#fff7ed",
    border: "1px solid #fed7aa",
  },
  errorTitle: {
    margin: 0,
    fontWeight: 800,
    color: "#9a3412",
  },
  errorDesc: {
    margin: "8px 0 12px",
    color: "#9a3412",
  },
  footer: {
    marginTop: 14,
    fontSize: 12,
    color: "#6b7280",
    textAlign: "center",
  },
  footerMuted: {
    opacity: 0.8,
  },
};
