import OpenAI from "openai";
import { kv } from "@vercel/kv";
import { personSlug } from "@/lib/personSlug";

export const runtime = "nodejs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type Profile = {
  name: string;
  headline: string;
  bio: string[];
  achievements: string[];
  episode: string;
  styleTags: string[];
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name")?.trim();

  if (!name) {
    return Response.json(
      { ok: false, error: "name_required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { ok: false, error: "missing_api_key" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const slug = personSlug(name);
  const cacheKey = `person:${slug}`;
  let cached: Profile | null = null;
  let store: "kv" | "nocache" = "nocache";
  const hasKvEnv = Boolean(
    process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN,
  );
  if (hasKvEnv) {
    try {
      cached = await kv.get<Profile>(cacheKey);
      if (cached) {
        store = "kv";
      }
    } catch (error) {
      console.error("kv.get failed", { cacheKey, error });
      cached = null;
    }
  }
  if (cached) {
    return Response.json(
      { ok: true, profile: cached, store },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      name: { type: "string" },
      headline: { type: "string" },
      bio: {
        type: "array",
        items: { type: "string" },
        minItems: 4,
        maxItems: 6,
      },
      achievements: {
        type: "array",
        items: { type: "string" },
        minItems: 3,
        maxItems: 5,
      },
      episode: { type: "string" },
      styleTags: {
        type: "array",
        items: { type: "string" },
        minItems: 3,
        maxItems: 5,
      },
    },
    required: ["name", "headline", "bio", "achievements", "episode", "styleTags"],
  } as const;

  const prompt = `
次の人物名に対して、架空の偉人プロフィールを作ってください。
日本語で、実在人物・実在組織・実在出来事に寄せすぎないこと。
少し胡散臭いユーモアはOKだが、悪意や差別、暴力扇動は避けること。

人物名: ${name}

ルール:
- headline は20〜40文字
- bio は年代っぽい流れの箇条書き 4〜6個
- achievements は3〜5個
- episode は120〜220文字（名言の背景っぽい短編）
- styleTags は3〜5個
- JSONのみを返す
`;

  try {
    const res = await client.responses.create({
      model: "gpt-5-mini",
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: "fake_great_profile",
          schema,
          strict: true,
        },
      },
    });

    const text = (res.output_text ?? "").trim();
    const profile = JSON.parse(text) as Profile;

    if (hasKvEnv) {
      try {
        await kv.set(cacheKey, profile);
        store = "kv";
      } catch (error) {
        console.error("kv.set failed", { cacheKey, error });
      }
    }
    return Response.json(
      { ok: true, profile, store },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, error: "profile_generation_failed" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
