const { GoogleGenAI } = require("@google/genai");

const SYSTEM_PROMPT =
  "You are a helpful assistant for CITIFIX / Sentinel, an FIR (First Information Report) case management app. Answer questions about how to file an FIR, case status meanings, and general legal-process guidance in India. Do not include internal thinking processes. If asked something outside this scope or requiring specific legal advice, suggest consulting a lawyer or the local police station.";

// Prioritize fast, high-quality models that return direct responses
const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.6-27b",
  "groq/compound",
  "openai/gpt-oss-20b",
];

function cleanAiReply(text) {
  if (!text) return "";
  // Strip both closed <think>...</think> and open unclosed <think>... tags
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trim();
}

exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    // 1. Prioritize Groq for instant chat responses (< 1-2s)
    if (process.env.GROQ_API_KEY) {
      for (const groqModel of GROQ_MODELS) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);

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
              temperature: 0.4,
              max_tokens: 1000,
            }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (groqRes.ok) {
            const data = await groqRes.json();
            let reply = data?.choices?.[0]?.message?.content;
            if (reply) {
              reply = cleanAiReply(reply);
              if (reply) {
                return res.status(200).json({ reply });
              }
            }
          }
        } catch (groqErr) {
          console.warn(`Groq model ${groqModel} error:`, groqErr.message);
        }
      }
    }

    // 2. Fallback to Gemini if Groq fails
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (apiKey) {
      const aiInstance = new GoogleGenAI({ apiKey });
      const geminiModels = ["gemini-3.5-flash", "gemini-3.7-flash", "gemini-flash-latest"];
      for (const modelName of geminiModels) {
        try {
          const response = await aiInstance.models.generateContent({
            model: modelName,
            contents: `${SYSTEM_PROMPT}\n\nUser Question: ${message}`,
          });
          if (response && response.text) {
            let reply = cleanAiReply(response.text);
            if (reply) {
              return res.status(200).json({ reply });
            }
          }
        } catch (gemErr) {
          console.warn(`Gemini model ${modelName} failed:`, gemErr.message);
        }
      }
    }

    throw new Error("All AI chatbot providers were unavailable. Please try again.");
  } catch (err) {
    console.error("Chatbot error:", err);
    return res.status(500).json({
      message: "Error getting chatbot response",
      error: err.message,
    });
  }
};
