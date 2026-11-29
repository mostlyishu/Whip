const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

async function generateResponse(message) {
  const completion = await groq.chat.completions.create({
    messages: [
      {
        role: "system",
        content:
          "You are Whip, a helpful, clear, and intelligent AI assistant.",
      },
      {
        role: "user",
        content: message,
      },
    ],
    model: "openai/gpt-oss-20b",
  });

  return completion.choices[0].message.content;
}

module.exports = {
  generateResponse,
};