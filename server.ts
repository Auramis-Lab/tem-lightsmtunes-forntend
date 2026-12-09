import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const apiKey = process.env.GEMINI_API_KEY || '';

const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const ttsAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function pcmBase64ToWavBase64(pcmBase64: string, sampleRate = 24000, channels = 1, bitsPerSample = 16): string {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]).toString('base64');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiReady: Boolean(apiKey) });
  });

  app.post('/api/ai/tts', async (req, res) => {
    const script = typeof req.body?.script === 'string' ? req.body.script.trim().slice(0, 1200) : '';
    const tone = typeof req.body?.tone === 'string' ? req.body.tone.trim().slice(0, 80) : 'Editorial & Warm';
    const voiceProfile = typeof req.body?.voiceProfile === 'string' ? req.body.voiceProfile : 'Maya Narrator';

    if (!script) {
      res.status(400).json({ error: 'Script text is required.' });
      return;
    }

    if (!ttsAi) {
      res.json({ audioDataUrl: null, fallback: true, message: 'Using local studio preview synth.' });
      return;
    }

    const voiceName = voiceProfile.toLowerCase().includes('announcer') ? 'Charon' : 'Kore';

    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            parts: [
              {
                text: `Speak in a ${tone.toLowerCase()} commercial film narration style: ${script}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const pcmBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!pcmBase64) {
        res.json({ audioDataUrl: null, fallback: true });
        return;
      }

      const wavBase64 = pcmBase64ToWavBase64(pcmBase64, 24000, 1, 16);
      res.json({
        audioDataUrl: `data:audio/wav;base64,${wavBase64}`,
        fallback: false,
      });
    } catch (err) {
      console.error('TTS generation error:', err);
      res.json({ audioDataUrl: null, fallback: true });
    }
  });

  app.post('/api/ai/enhance-prompt', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 1000) : '';
    const modality = typeof req.body?.modality === 'string' ? req.body.modality : 'shot';

    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    if (!ai) {
      res.json({ enhancedPrompt: `${prompt}, 35mm cinema lens, subtle atmospheric haze, calibrated color grade` });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Enhance this AI ${modality} prompt for a commercial film studio in one concise paragraph (under 45 words). Keep the original subject and add lighting, lens, and texture details. Output only the enhanced prompt text.\n\nPrompt: ${prompt}`,
      });

      const enhancedPrompt = response.text?.trim() || prompt;
      res.json({ enhancedPrompt });
    } catch (err) {
      console.error('Enhance prompt error:', err);
      res.json({ enhancedPrompt: prompt });
    }
  });

  app.post('/api/ai/captions', async (req, res) => {
    const projectName = typeof req.body?.projectName === 'string' ? req.body.projectName.slice(0, 120) : 'Autumn Sneaker Launch';
    const scriptHint = typeof req.body?.scriptHint === 'string' ? req.body.scriptHint.slice(0, 600) : '';

    const defaultCaptions = [
      { id: 'cap-1', text: 'Designed for the urban rush.', startSec: 0, durationSec: 4 },
      { id: 'cap-2', text: 'Featherlight knit meets wet asphalt.', startSec: 4.5, durationSec: 4.2 },
      { id: 'cap-3', text: 'Built for golden hour momentum.', startSec: 9.2, durationSec: 4.3 },
    ];

    if (!ai) {
      res.json({ captions: defaultCaptions });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate 3 concise punchy commercial film captions for project "${projectName}". ${scriptHint ? `Voiceover context: "${scriptHint}".` : ''} Total timeline length is 14 seconds.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                startSec: { type: Type.NUMBER },
                durationSec: { type: Type.NUMBER },
              },
              required: ['text', 'startSec', 'durationSec'],
            },
          },
        },
      });

      const parsed = JSON.parse(response.text || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) {
        res.json({
          captions: parsed.slice(0, 4).map((c, idx) => ({
            id: `cap-ai-${idx + 1}`,
            text: String(c.text || '').slice(0, 80),
            startSec: Math.max(0, Math.min(12, Number(c.startSec) || idx * 4.5)),
            durationSec: Math.max(1.5, Math.min(5, Number(c.durationSec) || 3.8)),
          })),
        });
        return;
      }
      res.json({ captions: defaultCaptions });
    } catch (err) {
      console.error('Caption generation error:', err);
      res.json({ captions: defaultCaptions });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lights & Tunes Studio listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
