"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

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
  profile: Profile | null;
};

export default function PersonPage() {
  const searchParams = useSearchParams();
  const name = searchParams.get("name")?.trim() ?? "";
  const [state, setState] = useState<ViewState>({
    loading: Boolean(name),
    error: null,
    profile: null,
  });

  useEffect(() => {
    if (!name) return;
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await fetch(
          `/api/person?name=${encodeURIComponent(name)}`,
          { cache: "no-store" },
        );
        if (!response.ok) {
          throw new Error("取得に失敗しました。");
        }
        const data = (await response.json()) as {
          ok: boolean;
          profile?: Profile;
        };
        if (!data.ok || !data.profile) {
          throw new Error("取得に失敗しました。");
        }
        if (active) {
          setState({ loading: false, error: null, profile: data.profile });
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error ? error.message : "取得に失敗しました。";
          setState({ loading: false, error: message, profile: null });
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [name]);

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "48px 20px",
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji"',
        background:
          "radial-gradient(1200px 600px at 20% 0%, rgba(0,0,0,0.08), transparent 60%), radial-gradient(900px 500px at 100% 20%, rgba(0,0,0,0.06), transparent 55%), #fafafa",
        color: "#111827",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        {!name && (
          <section
            style={{
              background: "white",
              borderRadius: 16,
              padding: "22px 20px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.06)",
              border: "1px solid rgba(17,24,39,0.08)",
            }}
          >
            <p style={{ margin: 0 }}>名言ページから開いてください。</p>
            <p style={{ margin: "12px 0 0" }}>
              <Link href="/">トップへ戻る</Link>
            </p>
          </section>
        )}

        {name && state.loading && <p>読み込み中…</p>}

        {name && state.error && <p>{state.error}</p>}

        {name && state.profile && (
          <article
            style={{
              background: "white",
              borderRadius: 16,
              padding: "22px 20px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.06)",
              border: "1px solid rgba(17,24,39,0.08)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <header>
              <p style={{ margin: 0, fontSize: 12, color: "#6b7280" }}>Profile</p>
              <h1 style={{ margin: "6px 0 0", fontSize: 24 }}>
                {state.profile.name}
              </h1>
              <p style={{ margin: "8px 0 0", color: "#374151" }}>
                {state.profile.headline}
              </p>
            </header>

            <section>
              <h2 style={{ fontSize: 14, margin: "0 0 6px" }}>経歴</h2>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {state.profile.bio.map((item, index) => (
                  <li key={`bio-${index}`}>{item}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2 style={{ fontSize: 14, margin: "0 0 6px" }}>代表的な功績</h2>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {state.profile.achievements.map((item, index) => (
                  <li key={`ach-${index}`}>{item}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2 style={{ fontSize: 14, margin: "0 0 6px" }}>名言の背景</h2>
              <p style={{ margin: 0 }}>{state.profile.episode}</p>
            </section>

            <section style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {state.profile.styleTags.map((tag, index) => (
                <span
                  key={`tag-${index}`}
                  style={{
                    fontSize: 12,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "#f3f4f6",
                    color: "#374151",
                  }}
                >
                  {tag}
                </span>
              ))}
            </section>

            <footer>
              <Link href="/">名言ページへ戻る</Link>
            </footer>
          </article>
        )}
      </div>
    </main>
  );
}
