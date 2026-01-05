"use client";

import { useState } from "react";

type Tone = "quiet" | "experienced" | "mentor" | "anonymous";

export default function Home() {
  const [draft, setDraft] = useState("");
  const [tone, setTone] = useState<Tone>("quiet");
  const [loading, setLoading] = useState(false);

  const [post, setPost] = useState("");
  const [notes, setNotes] = useState("");
  const [riskFlags, setRiskFlags] = useState<string[]>([]);

  async function generate(instruction?: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft, tone, instruction }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data?.error || "Request failed");

      setPost(data.post || "");
      setNotes(data.notes || "");
      setRiskFlags(Array.isArray(data.risk_flags) ? data.risk_flags : []);
    } catch (e: any) {
      setPost("");
      setNotes(e.message || "Error");
      setRiskFlags(["request_failed"]);
    } finally {
      setLoading(false);
    }
  }

  function copy() {
    navigator.clipboard.writeText(post);
  }

  return (
    <main className="max-w-3xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-2">Speak online without feeling exposed.</h1>
      <p className="text-gray-600 mb-6">
        Turn a private thought into a LinkedIn post that sounds calm, competent, and human.
      </p>

      <label className="font-semibold block mb-2">What’s on your mind?</label>
      <p className="text-gray-600 mb-2">You can rant. The tool will clean it up into a professional post.</p>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={7}
        className="w-full p-3 border rounded-lg"
        placeholder="E.g. I was made redundant again and I’m angry but also scared about the future..."
      />

      <label className="font-semibold block mt-6 mb-2">Choose a voice</label>
      <div className="flex flex-wrap gap-2">
        <ToneBtn active={tone === "quiet"} onClick={() => setTone("quiet")}>
          Quiet Professional
        </ToneBtn>
        <ToneBtn active={tone === "experienced"} onClick={() => setTone("experienced")}>
          Experienced Perspective
        </ToneBtn>
        <ToneBtn active={tone === "mentor"} onClick={() => setTone("mentor")}>
          Mentor / Advisor
        </ToneBtn>
        <ToneBtn active={tone === "anonymous"} onClick={() => setTone("anonymous")}>
          Anonymous-safe
        </ToneBtn>
      </div>

      <button
        onClick={() => generate()}
        disabled={loading}
        className="mt-4 px-4 py-2 rounded-lg border"
      >
        {loading ? "Generating..." : "Generate post"}
      </button>

      <hr className="my-8" />

      <label className="font-semibold block mb-2">Your post</label>
      <textarea value={post} readOnly rows={9} className="w-full p-3 border rounded-lg" />

      <div className="flex flex-wrap gap-2 mt-3">
        <button onClick={copy} disabled={!post} className="px-3 py-2 rounded-lg border">
          Copy
        </button>

        <button
          onClick={() => generate("Make it shorter. Keep it professional and calm.")}
          disabled={loading || !draft}
          className="px-3 py-2 rounded-lg border"
        >
          Make it shorter
        </button>

        <button
          onClick={() =>
            generate("Make it safer. Remove anything that could be judged, misread, or reveal too much.")
          }
          disabled={loading || !draft}
          className="px-3 py-2 rounded-lg border"
        >
          Make it safer
        </button>

        <button
          onClick={() => generate("Try another version with the same tone and constraints.")}
          disabled={loading || !draft}
          className="px-3 py-2 rounded-lg border"
        >
          Try another version
        </button>
      </div>

      {notes && (
        <p className="mt-4 text-gray-700">
          <span className="font-semibold">Notes:</span> {notes}
        </p>
      )}

      {riskFlags.length > 0 && (
        <p className="mt-2 text-gray-500">
          <span className="font-semibold">Flags:</span> {riskFlags.join(", ")}
        </p>
      )}
    </main>
  );
}

function ToneBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-lg border ${active ? "bg-gray-100" : "bg-white"}`}
    >
      {children}
    </button>
  );
}
