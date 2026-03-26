import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { AnthropicVertex } from "@anthropic-ai/vertex-sdk";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy init clients to avoid crash if keys are missing
  let openai: OpenAI | null = null;
  let anthropicVertex: AnthropicVertex | null = null;

  const getOpenAI = () => {
    if (!openai) {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) throw new Error("OPENAI_API_KEY is missing");
      openai = new OpenAI({ apiKey });
    }
    return openai;
  };

  const getAnthropicVertex = () => {
    if (!anthropicVertex) {
      const projectId = process.env.GOOGLE_CLOUD_PROJECT;
      const region = process.env.GOOGLE_CLOUD_REGION || "us-central1";
      if (!projectId) throw new Error("GOOGLE_CLOUD_PROJECT is missing for Vertex AI");
      
      anthropicVertex = new AnthropicVertex({
        projectId,
        region,
      });
    }
    return anthropicVertex;
  };

  // API Routes
  app.get("/api/identity", async (req, res) => {
    try {
      const response = await fetch("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/email", {
        headers: { "Metadata-Flavor": "Google" }
      });
      if (!response.ok) throw new Error("Could not fetch identity from metadata server");
      const email = await response.text();
      res.json({ email });
    } catch (error: any) {
      res.status(500).json({ error: error.message, note: "Metadata server is only available in Cloud Run environment." });
    }
  });

  app.post("/api/gpt4", async (req, res) => {
    try {
      const { prompt } = req.body;
      const client = getOpenAI();
      const start = Date.now();
      const response = await client.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
      });
      const latency = Date.now() - start;
      
      res.json({
        text: response.choices[0].message.content,
        latency,
        usage: response.usage,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/claude", async (req, res) => {
    try {
      const { prompt } = req.body;
      const client = getAnthropicVertex();
      const start = Date.now();
      const response = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 4096,
        messages: [{ role: "user", content: prompt }],
      });
      const latency = Date.now() - start;

      res.json({
        text: response.content[0].type === 'text' ? response.content[0].text : '',
        latency,
        usage: response.usage,
      });
    } catch (error: any) {
      console.error("Claude Vertex Error:", error);
      let message = error.message;
      if (error.status === 403) {
        message = `Vertex AI Permission Denied (403). 
        - Project: ${process.env.GOOGLE_CLOUD_PROJECT}
        - Location: ${process.env.GOOGLE_CLOUD_REGION || 'global'}
        - Model: claude-sonnet-4-5
        
        Troubleshooting:
        1. Enable Vertex AI API in the Google Cloud Console.
        2. Enable Claude in Vertex AI Model Garden (requires clicking 'Enable' or 'Agree').
        3. Grant 'Vertex AI User' role to the Service Account (see footer).
        4. Check if 'global' location supports this model (try 'us-central1' if it fails).`;
      }
      res.status(error.status || 500).json({ error: message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
