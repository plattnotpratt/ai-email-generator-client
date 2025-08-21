import React, { useMemo, useState } from "react";

/**
 * Single‑page React app that calls your backend API.
 *
 * Assumptions (change as you like):
 *  - POST /api/generate  with JSON body: { topic, tone, length }
 *  - Backend returns JSON: { text: string }
 *  - Max output size: 500 words (enforced client‑side, trimmed if needed)
 */

const API_URL = "http://localhost:3000/generate"; // ← point this at your backend route or full URL

const tones = [
  { value: "professional", label: "Professional" },
  { value: "casual", label: "Casual" },
  { value: "friendly", label: "Friendly" },
  { value: "persuasive", label: "Persuasive" },
  { value: "technical", label: "Technical" },
  { value: "witty", label: "Witty" },
];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function countWords(s) {
  if (!s) return 0;
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function trimToWords(text, maxWords) {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  return words.slice(0, maxWords).join(" ") + "…";
}

export default function App() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState(tones[0].value);
  const [length, setLength] = useState(250); // desired words; will be capped at 500
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState("");

  const topicOk = topic.trim().length >= 3;
  const lengthOk = Number.isFinite(+length) && +length > 0;

  const disabled = !topicOk || !lengthOk || loading;

  const wordCount = useMemo(() => countWords(output), [output]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setOutput("");

    const payload = {
      topic: topic.trim(),
      tone,
      length: clamp(Number(length) || 1, 1, 500), // never ask for > 500 words
    };

    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
      }

      const data = await res.json();
      const text = typeof data?.aiText === "string" ? data.aiText : String(data ?? "");
      // Enforce hard cap of 500 words on anything displayed
      const trimmed = trimToWords(text, 500);
      setOutput(trimmed);
      console.log(output)
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!output) return;
    navigator.clipboard.writeText(output).catch(() => { });
  }

  function resetForm() {
    setTopic("");
    setTone(tones[0].value);
    setLength(250);
    setOutput("");
    setError("");
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 antialiased">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight">Prompt Generator</h1>
          <div className="text-xs text-gray-500">SPA • React • Fetch API</div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow p-5 grid gap-4"
        >
          <div className="grid gap-2">
            <label htmlFor="topic" className="font-medium">Topic</label>
            <textarea
              id="topic"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Benefits of remote work for small teams"
              className="w-full rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 p-3 min-h-[96px]"
            />
            <p className="text-sm text-gray-500">Describe the subject you want content about. Minimum 3 characters.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="grid gap-2">
              <label htmlFor="tone" className="font-medium">Tone</label>
              <select
                id="tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="rounded-xl border border-gray-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {tones.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              <p className="text-sm text-gray-500">Choose the writing voice.</p>
            </div>

            <div className="grid gap-2">
              <label htmlFor="length" className="font-medium">Length (words)</label>
              <input
                id="length"
                type="number"
                min={1}
                max={500}
                step={1}
                value={length}
                onChange={(e) => setLength(e.target.value)}
                className="rounded-xl border border-gray-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-sm text-gray-500">Target length. We’ll cap at 500 words.</p>
            </div>

            <div className="grid gap-2">
              <label className="font-medium">Actions</label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={disabled}
                  className={`flex-1 rounded-xl px-4 py-2 font-medium shadow ${disabled
                    ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                >
                  {loading ? "Generating…" : "Generate"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl px-4 py-2 font-medium shadow bg-white border hover:bg-gray-50"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-red-700">
              {error}
            </div>
          )}
        </form>

        <section className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold">Output</h2>
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span>{wordCount} words</span>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!output}
                className={`rounded-lg px-3 py-1 border shadow-sm font-medium ${output ? "bg-white hover:bg-gray-50" : "bg-gray-100 text-gray-400"
                  }`}
                title="Copy to clipboard"
              >
                Copy
              </button>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-4 min-h-[160px] whitespace-pre-wrap">
            {output ? (
              output
            ) : (
              <span className="text-gray-400">Your generated content will appear here.</span>
            )}
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Note: The displayed response is strictly limited to 500 words. If the backend returns longer text,
            this app trims it to the first 500 words and appends an ellipsis.
          </p>
        </section>
      </main>

      <footer className="max-w-3xl mx-auto px-4 py-8 text-center text-sm text-gray-500">
        test
      </footer>
    </div>
  );
}
