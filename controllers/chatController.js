
exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    if (!process.env.GROQ_API_KEY) {
      throw new Error("Groq API key is not configured");
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content:
                "You are a helpful assistant for CITIFIX, an FIR (First Information Report) case management app. Answer questions about how to file an FIR, case status meanings, and general legal-process guidance in India. If asked something outside this scope or requiring specific legal advice, say you don't know and suggest consulting a lawyer or the local police station.",
            },
            { role: "user", content: message },
          ],
          temperature: 0.5,
          max_tokens: 500,
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Groq API error: ${response.status} ${errText}`);
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;

    if (!reply) {
      throw new Error("No reply returned from Groq");
    }

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({
      message: "Error getting chatbot response",
      error: err.message,
    });
  }
};
