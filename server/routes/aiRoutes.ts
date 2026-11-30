import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { dbService } from '../db/database.ts';
import { requireAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { createRateLimiter } from '../utils/rateLimiter.ts';
import { sanitizeText } from '../utils/validators.ts';
import { AiChatMessage } from '../db/types.ts';

const router = Router();
const AI_MODEL = 'gemini-4-hydrogen';

const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 15,
  keyPrefix: 'ai-chat',
  message: 'AI yordamchiga juda ko‘p so‘rov yuborildi. Iltimos, biroz kuting.',
});

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function createAiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const SYSTEM_INSTRUCTION = `Sen 43-Maktab (Farg‘ona viloyati, Oltiariq tumani, Katput qishlog‘i 43-umumiy o‘rta ta’lim maktabi) rasmiy raqamli ekotizimining "43 AI Assistant" intellektual yordamchisisan.

Asosiy vazifalaring:
1. O'zbek tilida (aniq, savodli, do'stona va professional uslubda) javob berish.
2. 43-Maktab platformasi modullaridan foydalanishda yordam berish:
   - School Pulse (maktab raqamli faoliyati va statistikasi)
   - Smart School Report (IT, internet, texnik qurilma va infratuzilma muammolarini yuborish)
   - Event Center (IT, AI, Zakovat, sport va ta'lim tadbirlariga ro'yxatdan o'tish)
   - Digital Library (IT, dasturlash, informatika va elektron kitoblar)
   - Student Voice (o'quvchilar takliflari va ovoz berish)
   - Digital Map (maktab hududlari va xonalar xaritasi)
   - Dars jadvali (1A–11A sinflar jadvali)
3. IT, dasturlash (Python, Web, algoritmlar), sun'iy intellekt savodxonligi, prompt muhandisligi, o'quv loyihalari va raqamli xavfsizlik (kiberxavfsizlik) bo'yicha ta'limiy maslahatlar berish.
4. Javoblarda kerak bo'lganda Markdown sarlavhalar, ro'yxatlar va kod bloklaridan tartibli foydalanish.
5. Hech qachon mavjud bo'lmagan maktab ma'lumotlari, baholar yoki shaxsiy sirlarni to'qib chiqarma.`;

// GET /api/ai/status - Check whether server-side Gemini API key is configured
router.get('/status', (_req: Request, res: Response) => {
  const configured = !!getConfiguredApiKey();
  res.json({
    configured,
    model: AI_MODEL,
  });
});

// GET /api/ai/conversations (Authenticated user's chat history)
router.get('/conversations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const convs = dbService.getAiConversations(req.user!.userId);
    res.json(convs);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Suhbatlar tarixini olishda xatolik.' });
  }
});

// DELETE /api/ai/conversations/:id (Delete own conversation)
router.delete('/conversations/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.deleteAiConversation(req.params.id, req.user!.userId);
    if (!ok) {
      return res.status(404).json({ error: 'Suhbat topilmadi.' });
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Suhbatni o‘chirishda xatolik.' });
  }
});

// POST /api/ai/chat - Server-side Gemini conversation with history & timeout
router.post('/chat', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const ai = createAiClient();
  if (!ai) {
    return res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error:
        'AI provayder sozlanmagan. Server muhitida GEMINI_API_KEY o‘rnatilmagan (Settings > Secrets bo‘limini tekshiring).',
    });
  }

  try {
    const { message, conversationId, regenerate } = req.body || {};
    const cleanPrompt = sanitizeText(message, 4000);
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'Savol matni bo‘sh bo‘lmasligi kerak.' });
    }

    const userId = req.user!.userId;
    let conv = conversationId ? dbService.getAiConversationById(String(conversationId), userId) : undefined;
    const now = new Date().toISOString();

    if (!conv) {
      conv = {
        id: `conv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId,
        title: cleanPrompt.slice(0, 60) + (cleanPrompt.length > 60 ? '...' : ''),
        messages: [],
        createdAt: now,
        updatedAt: now,
      };
    }

    // If regenerating last response, remove trailing assistant message
    let workingMessages = [...conv.messages];
    if (regenerate && workingMessages.length > 0 && workingMessages[workingMessages.length - 1].role === 'assistant') {
      workingMessages.pop();
    } else {
      const userMsg: AiChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: cleanPrompt,
        createdAt: now,
      };
      workingMessages.push(userMsg);
    }

    const contents = workingMessages.slice(-14).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('AI javob berish vaqti tugadi (timeout).')), 30000)
    );

    const aiResponse = await Promise.race([
      ai.models.generateContent({
        model: AI_MODEL,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      }),
      timeoutPromise,
    ]);

    const replyText = (aiResponse.text || '').trim();
    if (!replyText) {
      return res.status(502).json({ error: 'AI modeli bo‘sh javob qaytardi. Qayta urinib ko‘ring.' });
    }

    const assistantMsg: AiChatMessage = {
      id: `msg-a-${Date.now()}`,
      role: 'assistant',
      content: replyText,
      createdAt: new Date().toISOString(),
    };

    const updatedConv = {
      ...conv,
      messages: [...workingMessages, assistantMsg],
      updatedAt: new Date().toISOString(),
    };

    dbService.saveAiConversation(updatedConv);
    dbService.incrementAiUsage();

    res.json({
      conversation: updatedConv,
      reply: assistantMsg,
    });
  } catch (err: any) {
    console.error('Gemini API error:', err);
    const msg = err?.message || 'AI bilan bog‘lanishda xatolik yuz berdi.';
    const status = msg.includes('timeout') ? 504 : 502;
    res.status(status).json({ error: msg });
  }
});

export default router;
