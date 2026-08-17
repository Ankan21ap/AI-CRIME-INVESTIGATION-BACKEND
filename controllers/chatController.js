const { GoogleGenAI } = require("@google/genai");

let ai = null;

function getAiInstance() {
  if (!ai && (process.env.GEMINI_API_KEY || process.env.GOOGLE_MAPS_API_KEY)) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

const SYSTEM_PROMPT =
  "You are a helpful assistant for CITIFIX / Sentinel, an FIR (First Information Report) case management app. Answer questions about how to file an FIR, case status meanings, and general legal-process guidance in India. If asked something outside this scope or requiring specific legal advice, suggest consulting a lawyer or the local police station.";

const GROQ_MODELS = [
  "qwen/qwen3.6-27b",
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "groq/compound",
];

exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    // 1. Try Gemini first
    const aiInstance = getAiInstance();
    if (aiInstance) {
      const geminiModels = ["gemini-3.5-flash", "gemini-3.7-flash", "gemini-flash-latest"];
      for (const modelName of geminiModels) {
        try {
          const response = await aiInstance.models.generateContent({
            model: modelName,
            contents: `${SYSTEM_PROMPT}\n\nUser Question: ${message}`,
          });
          if (response && response.text) {
            let reply = response.text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
            if (reply) {
              return res.status(200).json({ reply });
            }
          }
        } catch (err) {
          console.warn(`Gemini chatbot attempt with ${modelName} failed (${err.message}). Trying fallback...`);
        }
      }
    }

    // 2. Fallback to Groq with active model pool
    if (process.env.GROQ_API_KEY) {
      for (const groqModel of GROQ_MODELS) {
        try {
          const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            },
            body: JSON.stringify({
              model: groqModel,
              messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: message },
              ],
              temperature: 0.5,
              max_tokens: 600,
            }),
          });

          if (groqRes.ok) {
            const data = await groqRes.json();
            let reply = data?.choices?.[0]?.message?.content;
            if (reply) {
              // Strip reasoning/think tags if present
              reply = reply.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
              if (reply) {
                return res.status(200).json({ reply });
              }
            }
          } else {
            console.warn(`Groq model ${groqModel} returned status ${groqRes.status}`);
          }
        } catch (groqErr) {
          console.warn(`Groq model ${groqModel} error:`, groqErr.message);
        }
      }
    }

    throw new Error("All AI providers (Gemini & Groq) are currently unavailable or model quota reached.");
  } catch (err) {
    console.error("Chatbot error:", err);
    return res.status(500).json({
      message: "Error getting chatbot response",
      error: err.message,
    });
  }
};
