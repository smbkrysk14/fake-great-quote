"use client";

import { useEffect, useState } from "react";

const LAST_DATE_KEY = "fgq:lastDate";
const QUOTE_KEY = "fgq:quote";

type QuotePayload = {
  id: string;
  person: string;
  quote: string;
};

type ViewState = {
  loading: boolean;
  error: string | null;
  data: QuotePayload | null;
};

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function Home() {
  const [state, setState] = useState<ViewState>({
    loading: true,
    error: null,
    data: null,
  });

  useEffect(() => {
    let active = true;

    const loadQuote = async () => {
      const today = getToday();
      const lastDate = localStorage.getItem(LAST_DATE_KEY);
      const cached = localStorage.getItem(QUOTE_KEY);

      if (lastDate === today && cached) {
        try {
          const parsed = JSON.parse(cached) as QuotePayload;
          if (active) {
            setState({ loading: false, error: null, data: parsed });
          }
          return;
        } catch {
          localStorage.removeItem(QUOTE_KEY);
        }
      }

      if (active) {
        setState((prev) => ({ ...prev, loading: true, error: null }));
      }

      try {
        const response = await fetch("/api/quote", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("API error");
        }
        const data = (await response.json()) as QuotePayload;
        localStorage.setItem(LAST_DATE_KEY, today);
        localStorage.setItem(QUOTE_KEY, JSON.stringify(data));
        if (active) {
          setState({ loading: false, error: null, data });
        }
      } catch {
        if (active) {
          setState({ loading: false, error: "取得に失敗しました。", data: null });
        }
      }
    };

    loadQuote();

    return () => {
      active = false;
    };
  }, []);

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
              <p style={styles.loadingText}>生成中…</p>
            </div>
          )}

          {state.error && (
            <div style={styles.errorBox} role="alert">
              <p style={styles.errorTitle}>うまく取得できませんでした</p>
              <p style={styles.errorDesc}>{state.error}</p>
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
              <p style={styles.person}>— {state.data.person}</p>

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
                    localStorage.removeItem(LAST_DATE_KEY);
                    localStorage.removeItem(QUOTE_KEY);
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
