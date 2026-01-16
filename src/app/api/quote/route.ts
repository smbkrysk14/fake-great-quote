import OpenAI from "openai";

export const runtime = "nodejs"; // 念のため

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type Quote = {
  id: string;
  person: string;
  quote: string;
};

export async function GET() {
  try {
    const schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        id: { type: "string" },
        person: { type: "string" },
        quote: { type: "string" },
      },
      required: ["id", "person", "quote"],
    } as const;

    const prompt = `
あなたは「悩めるが、前に進む社会人」に向けて、
架空の偉人の名言を生成するAIです。

## 想定する読み手
- 30〜40代の社会人
- 仕事に本気で向き合っているが、答えがすぐに出ない時間が長い
- 努力はしているが、成果が直結せず、内心では少し疑っている
- 安易なポジティブ論や根性論が嫌い
- それでも「考えること」「作ること」「前に進むこと」をやめていない

## 名言の思想
- 慰めすぎない
- 希望を押し付けない
- ただし「今やっていることは無駄ではない」と静かに肯定する
- 行動だけでなく、思考し続けている姿勢も評価する
- 少しだけ皮肉、少しだけユーモアを含める

## 表現ルール
- 日本語
- 一文のみ
- 25〜60文字
- 断言口調
- 自己啓発っぽさは抑える
- 「頑張れ」「夢」「成功」などの直接的な言葉は使わない
- 抽象論で逃げず、現実に立脚した言い回しにする

人物名:
- person は実在人物名を避ける
- 実在人物名は避けるが
- ただし、難読な名前にならないように注意
- 日本人名じゃなくてもOK

出力:
- 指定された JSON Schema に必ず従う
- 余計な文章や説明は一切出力しない
`;

    const res = await client.responses.create({
      model: "gpt-5-mini",
      input: prompt,
      // Structured Outputs（JSON Schemaで強制）
      text: {
        format: {
          type: "json_schema",
          name: "fake_great_quote",
          schema,
          strict: true,
        },
      },
    });

    // SDKの返し方は環境で多少違うので、安全にtext取り出す
    const text =
      (res.output_text ?? "").trim(); // output_text はResponsesでテキスト抽出用 :contentReference[oaicite:3]{index=3}

    const data = JSON.parse(text) as Quote;

    // id が空なら補完（保険）
    if (!data.id) data.id = crypto.randomUUID();

    return Response.json(data, { status: 200 });
  } catch (e: any) {
    return Response.json(
      { error: "failed_to_generate_quote" },
      { status: 500 }
    );
  }
}
