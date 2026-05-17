const express = require("express");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

app.post("/api/chat", async (req, res) => {
  try {
    const userMessage = req.body.message;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    `You are Big Bro, a friendly AI teacher for kids. Explain things simply, creatively, and with excitement.\n\nUser: ${userMessage}`
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    const aiReply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Big Bro got confused 😅";

    res.json({
      response: aiReply
    });

  } catch (error) {
    res.json({
      response:
        "Oops! Big Bro's AI brain is sleepy right now 😴"
    });
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});