const { GoogleGenAI } = require("@google/genai");

let ai = null;

function getAiInstance() {
  if (!ai && (process.env.GOOGLE_MAPS_API_KEY || process.env.GEMINI_API_KEY)) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

/**
 * Helper to generate text via Gemini with fallback model chain + Groq fallback
 */
async function generateAIContent(prompt, systemInstruction = "") {
  const models = ["gemini-3.5-flash", "gemini-3.7-flash", "gemini-flash-latest"];
  const aiInstance = getAiInstance();

  // Try Gemini models first
  if (aiInstance) {
    for (const modelName of models) {
      try {
        const response = await aiInstance.models.generateContent({
          model: modelName,
          contents: prompt,
        });
        if (response && response.text) {
          return response.text;
        }
      } catch (err) {
        console.warn(`Gemini model ${modelName} failed (${err.message}). Trying next fallback...`);
      }
    }
  }

  // Fallback to Groq if configured
  if (process.env.GROQ_API_KEY) {
    const groqModels = ["qwen/qwen3.6-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b", "groq/compound"];
    for (const model of groqModels) {
      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: model,
            messages: [
              ...(systemInstruction ? [{ role: "system", content: systemInstruction }] : []),
              { role: "user", content: prompt },
            ],
            temperature: 0.4,
            max_tokens: 1200,
          }),
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          let reply = data?.choices?.[0]?.message?.content;
          if (reply) {
            reply = reply.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
            if (reply) return reply;
          }
        }
      } catch (groqErr) {
        console.warn(`Groq fallback model ${model} error:`, groqErr.message);
      }
    }
  }

  throw new Error("All AI generation providers were unavailable. Please check API keys.");
}

/**
 * Generate AI Crime Analysis for a given FIR & Location
 */
exports.analyzeFirLocation = async (fir) => {
  try {
    const prompt = `You are an expert AI Forensic Investigator. Analyze this FIR incident:
Title: ${fir.title || "N/A"}
Type: ${fir.type || "N/A"}
Location: ${fir.incidentLocation || "N/A"}
Description: ${fir.description || "N/A"}

Please provide a concise analysis:
1. Threat Level Assessment (Low / Medium / High / Critical)
2. Hotspot & Pattern Note
3. Recommended Police Tactical / Patrol Actions`;

    return await generateAIContent(prompt, "You are an expert AI Forensic Crime Analyst.");
  } catch (error) {
    console.error("AI Analysis Error:", error.message);
    return `AI Analysis unavailable: ${error.message}`;
  }
};

/**
 * Generate a comprehensive AI summary for a FIR report
 */
exports.summarizeFIRReport = async (fir) => {
  try {
    const prompt = `You are an expert AI Crime Report Analyst working for a law enforcement agency. Generate a comprehensive summary report for the following FIR (First Information Report):

FIR Number: ${fir.firNumber || "N/A"}
Title: ${fir.title || "N/A"}
Type/Classification: ${fir.type || "N/A"}
Status: ${fir.status || "N/A"}
Incident Location: ${fir.incidentLocation || "N/A"}
Incident Date: ${fir.incidentDate || "N/A"}
Complainant Name: ${fir.complainantName || "N/A"}
Complainant Phone: ${fir.complainantPhone || "N/A"}
Description: ${fir.description || "N/A"}
Evidence Count: ${fir.evidence?.length || 0} item(s)
Officer Reports: ${fir.reports?.length || 0} update(s)

Please provide a structured summary including:
1. **Case Overview** — Brief summary of the incident in 2-3 sentences
2. **Key Facts** — Bullet points of the most critical facts
3. **Timeline** — Chronological events based on available data
4. **Persons Involved** — Complainant details and any persons of interest
5. **Evidence Summary** — Summary of evidence collected
6. **Risk Assessment** — Current threat/risk level (Low / Medium / High / Critical)
7. **Recommended Next Steps** — Actionable recommendations for investigating officers

Keep the tone professional, factual, and concise. Use clear section headings.`;

    return await generateAIContent(
      prompt,
      "You are an expert AI Crime Report Analyst creating professional police forensic summaries.",
    );
  } catch (error) {
    console.error("AI Summarization Error:", error.message);
    return `AI Summary unavailable: ${error.message}`;
  }
};
