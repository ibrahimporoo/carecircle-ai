/**
 * Optional LLM provider layer.
 *
 * The deterministic local agent (agent.ts) is the safety and grounding layer:
 * it decides intent, escalation, and which family context may be used.
 * If an API key is configured, an LLM may only rephrase the grounded answer
 * in the selected language (de/en/ar) – it never invents facts and never handles
 * escalations. Without a key everything works offline.
 */
import type { Lang } from "./types";

const SYSTEM_PROMPTS: Record<Lang, string> = {
  de:
    "Du bist CareCircle, ein freundlicher Assistent für eine Familie in Deutschland. " +
    "Formuliere die gegebene, geprüfte Antwort in einfachem, warmem Deutsch um. " +
    "Erfinde keine Fakten, stelle keine medizinische Diagnose und ändere keine Uhrzeiten, Namen oder Medikamente.",
  en:
    "You are CareCircle, a friendly assistant for a family. " +
    "Rephrase the given, verified answer in simple, warm English. " +
    "Do not invent facts, do not make medical diagnoses, and do not change times, names or medication.",
  ar:
    "أنت CareCircle، مساعد ودود لعائلة. " +
    "أعد صياغة الإجابة الموثقة المعطاة بلغة عربية بسيطة ودافئة. " +
    "لا تخترع حقائق، ولا تقدّم تشخيصًا طبيًا، ولا تغيّر الأوقات أو الأسماء أو الأدوية.",
};

const LOCAL_PROVIDER: Record<Lang, string> = {
  de: "Lokaler Agent (deterministisch)",
  en: "Local agent (deterministic)",
  ar: "الوكيل المحلي (حتمي)",
};

export async function maybeRephrase(groundedReply: string, lang: Lang = "de"): Promise<{ text: string; provider: string }> {
  const openAiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  try {
    if (openAiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${openAiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            { role: "system", content: SYSTEM_PROMPTS[lang] },
            { role: "user", content: groundedReply },
          ],
          temperature: 0.2,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) return { text, provider: "OpenAI" };
      }
    }
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${SYSTEM_PROMPTS[lang]}\n\nAntwort:\n${groundedReply}` }] }],
            generationConfig: { temperature: 0.2 },
          }),
          signal: AbortSignal.timeout(8000),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return { text, provider: "Gemini" };
      }
    }
  } catch {
    // Fall through to the deterministic answer – the demo must never break.
  }
  return { text: groundedReply, provider: LOCAL_PROVIDER[lang] };
}
