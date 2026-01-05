import OpenAI from "openai";

export const runtime = "nodejs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type Tone = "quiet" | "experienced" | "mentor" | "anonymous";

function toneLabel(tone: Tone) {
  switch (tone) {
    case "quiet":
      return "Quiet Professional";
    case "experienced":
      return "Experienced Perspective";
    case "mentor":
      return "Mentor / Advisor";
    case "anonymous":
      return "Anonymous-safe";
  }
}

export async function POST(req: Request) {
  try {
    const { draft, tone, instruction } = (await req.json()) as {
      draft: string;
      tone: Tone;
      instruction?: string;
    };

    if (!process.env.OPENAI_API_KEY) {
      return new Response(JSON.stringify({ error: "Missing OPENAI_API_KEY. Check .env.local." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!draft || draft.trim().length < 10) {
      return new Response(JSON.stringify({ error: "Please enter a bit more text." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const system = `
You are a writing assistant for professionals aged 35–55.
Goal: transform raw thoughts into a LinkedIn post that feels safe, calm, competent, and human.

Constraints:
- No emojis.
- No hashtags.
- No thought-leader clichés (e.g., "Here's the thing", "Let that sink in", "10x", "I'm humbled").
- No insulting employers/colleagues. No blaming. No rage.
- Avoid desperation language.
- 120–220 words unless user asks shorter.
- Short paragraphs (1–2 sentences).

Safety:
- If tone is "Anonymous-safe", remove or generalize identifying details (names, companies, locations, exact dates).
- If the draft contains risky accusations/defamation, neutralize into general, non-specific language.
`.trim();

        const developer = `
Tone: ${toneLabel(tone)}
Task: Rewrite the user's draft into ONE LinkedIn post following the constraints.

Write like a real experienced professional, not a blog.
Use this structure:
1) Hook (1 calm sentence)
2) 2–4 short paragraphs: what happened → what I’m learning → what I’m doing next
3) Optional close: a simple question or takeaway (no forced engagement bait)

Avoid generic advice like "stay connected with your network" unless the user actually mentioned networking.
Keep it human and specific while staying safe.

Tone guidance:
- Quiet Professional: calm, concise, no drama, grounded.
- Experienced Perspective: reflective, one clear lesson, steady voice.
- Mentor/Advisor: practical guidance, gentle authority, not preachy.
- Anonymous-safe: remove identifying details but keep lived experience.

Return STRICT JSON with keys: post (string), risk_flags (string array), notes (string).
`.trim();


    const user = `Draft:\n${draft}\n\nOptional instruction:\n${instruction ?? ""}`.trim();

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: system },
        { role: "developer", content: developer },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const text = completion.choices?.[0]?.message?.content ?? "";
    let data: any;

    try {
      data = JSON.parse(text);
    } catch {
      data = {
        post: text.trim(),
        risk_flags: ["json_parse_failed"],
        notes: "Returned non-JSON; please retry.",
      };
    }

    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    // This prints the REAL error in your terminal
    console.error("API /generate error:", err);

    return new Response(
      JSON.stringify({
        error: "Something went wrong in /api/generate.",
        details: String(err?.message ?? err),
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
