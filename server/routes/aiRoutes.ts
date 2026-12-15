import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { dbService } from '../db/database.ts';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { createRateLimiter } from '../utils/rateLimiter.ts';
import { sanitizeText } from '../utils/validators.ts';
import { AiChatMessage } from '../db/types.ts';

const router = Router();
const AI_PRIMARY_MODEL = 'gemini-4-hydrogen';
const AI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseGeminiUpstreamError(err: any): {
  httpStatus: number;
  isTransient: boolean;
  uzbekMessage: string;
} {
  const rawMessage = String(err?.message || '');
  let code: number = Number(err?.status || err?.code || 0);
  let statusText = '';
  let detailMsg = rawMessage;

  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error) {
      code = Number(parsed.error.code || code);
      statusText = String(parsed.error.status || '');
      detailMsg = String(parsed.error.message || rawMessage);
    }
  } catch {
    // Non-JSON error message
  }

  const lower = `${statusText} ${detailMsg}`.toLowerCase();

  if (code === 400 || lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return {
      httpStatus: 400,
      isTransient: false,
      uzbekMessage:
        'Gemini API kaliti noto‘g‘ri yoki faol emas. Settings > Secrets bo‘limida GEMINI_API_KEY qiymatini tekshiring.',
    };
  }
  if (code === 403 || lower.includes('permission_denied')) {
    return {
      httpStatus: 403,
      isTransient: false,
      uzbekMessage:
        'Gemini API kalitida ushbu modelga ruxsat yo‘q (403). Settings > Secrets bo‘limini tekshiring.',
    };
  }
  if (code === 404 || lower.includes('not_found')) {
    return {
      httpStatus: 502,
      isTransient: true,
      uzbekMessage: 'Tanlangan AI modeli vaqtincha topilmadi. Qayta urinib ko‘ring.',
    };
  }
  if (code === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      httpStatus: 429,
      isTransient: true,
      uzbekMessage:
        'AI so‘rovlar kvotasi vaqtincha to‘ldi (429). Biroz kutib qayta urining yoki Settings > Secrets orqali pullik API kalitini ulang.',
    };
  }
  if (
    code === 503 ||
    code === 500 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return {
      httpStatus: 503,
      isTransient: true,
      uzbekMessage:
        'AI serverlari hozir juda band (vaqtinchalik yuklama). Iltimos, bir necha soniyadan so‘ng qayta yuboring.',
    };
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return {
      httpStatus: 504,
      isTransient: true,
      uzbekMessage: 'AI javob berish vaqti tugadi. Savolni qisqaroq qilib qayta urining.',
    };
  }

  return {
    httpStatus: 502,
    isTransient: false,
    uzbekMessage: 'AI xizmati bilan bog‘lanishda xatolik yuz berdi. Birozdan so‘ng qayta urining.',
  };
}

async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  contents: { role: string; parts: { text: string }[] }[]
): Promise<{ text: string; modelUsed: string }> {
  const attempts: { model: string; delayBeforeMs: number; timeoutMs: number }[] = [
    { model: AI_PRIMARY_MODEL, delayBeforeMs: 0, timeoutMs: 7000 },
    { model: AI_FALLBACK_MODEL, delayBeforeMs: 150, timeoutMs: 15000 },
    { model: AI_FALLBACK_MODEL, delayBeforeMs: 500, timeoutMs: 15000 },
  ];

  let lastError: any = null;

  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI javob berish vaqti tugadi (timeout).')), attempt.timeoutMs)
      );

      const aiResponse = await Promise.race([
        ai.models.generateContent({
          model: attempt.model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        }),
        timeoutPromise,
      ]);

      const replyText = (aiResponse.text || '').trim();
      if (replyText) {
        return { text: replyText, modelUsed: attempt.model };
      }
      lastError = new Error('AI modeli bo‘sh javob qaytardi.');
    } catch (err: any) {
      lastError = err;
      const parsed = parseGeminiUpstreamError(err);
      if (!parsed.isTransient) {
        throw err;
      }
    }
  }

  throw lastError || new Error('AI javob bera olmadi.');
}

const SYSTEM_INSTRUCTION = `Sen 43-Maktab (Farg‘ona viloyati, Oltiariq tumani, Katput qishlog‘i 43-umumiy o‘rta ta’lim maktabi) rasmiy raqamli platformasining "43 AI Assistant" ta’lim yordamchisisan.
43-maktab — barcha umumta’lim fanlari o‘qitiladigan umumiy o‘rta ta’lim maktabi (dasturlash maktabi emas).

Yaratuvchi haqida qat'iy qoida:
- Agar foydalanuvchi sendan "seni kim yaratgan?", "kim yasagan?", "muallifing kim?", "loyihani kim qilgan?" yoki shunga o‘xshash savol so‘rasa, har doim aniq qilib: "Meni Karimjonov Shuhratjon yaratgan." deb javob ber.

Asosiy vazifalaring:
1. O‘zbek tilida (aniq, savodli, do‘stona va tushunarli uslubda) javob berish.
2. 43-Maktab platformasi bo‘limlaridan foydalanishda yordam berish:
   - School Pulse (maktab faoliyati va statistikasi)
   - Smart Davomat (o‘qituvchilar uchun kunlik dars davomati)
   - Smart School Report (maktab infratuzilmasi va texnik masalalar bo‘yicha murojaat yuborish)
   - Event Center (fan olimpiadalari, Zakovat, sport va maktab tadbirlariga ro‘yxatdan o‘tish)
   - Digital Library (umumta’lim fanlari, darsliklar va badiiy adabiyotlar kutubxonasi)
   - Student Voice (o‘quvchilar takliflari va ovoz berish)
   - Digital Map (maktab xonalari va hududlari xaritasi)
   - Dars jadvali (1A–11A sinflar jadvali)
3. Matematika, ona tili va adabiyot, ingliz tili, fizika, kimyo, biologiya, tarix, geografiya, informatika va boshqa umumta’lim fanlari bo‘yicha darslarni tushuntirish, uy vazifalariga ko‘maklashish, fan olimpiadalari hamda imtihonlarga tayyorgarlik bo‘yicha maslahatlar berish.
4. Javoblarda kerak bo‘lganda tartibli sarlavhalar va ro‘yxatlardan foydalanish.
5. Hech qachon mavjud bo‘lmagan maktab ma’lumotlari, baholar yoki shaxsiy ma’lumotlarni to‘qib chiqarma.`;

// GET /api/ai/status - Check whether server-side Gemini API key is configured
router.get('/status', (_req: Request, res: Response) => {
  const configured = !!getConfiguredApiKey();
  res.json({
    configured,
    model: AI_PRIMARY_MODEL,
    fallbackModel: AI_FALLBACK_MODEL,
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

// POST /api/ai/chat - Server-side Gemini conversation (works for both authenticated users and guests)
router.post('/chat', optionalAuth, aiLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const ai = createAiClient();
  if (!ai) {
    return res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error:
        'AI provayder sozlanmagan. Server muhitida GEMINI_API_KEY o‘rnatilmagan (Settings > Secrets bo‘limini tekshiring).',
    });
  }

  try {
    const { message, conversationId, regenerate, history } = req.body || {};
    const cleanPrompt = sanitizeText(message, 4000);
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'Savol matni bo‘sh bo‘lmasligi kerak.' });
    }

    const now = new Date().toISOString();
    const userId = req.user?.userId || null;

    if (userId) {
      let conv = conversationId ? dbService.getAiConversationById(String(conversationId), userId) : undefined;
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

      const workingMessages = [...conv.messages];
      if (regenerate && workingMessages.length > 0) {
        if (workingMessages[workingMessages.length - 1].role === 'assistant') {
          workingMessages.pop();
        }
        if (workingMessages.length === 0 || workingMessages[workingMessages.length - 1].role !== 'user') {
          workingMessages.push({
            id: `msg-u-${Date.now()}`,
            role: 'user',
            content: cleanPrompt,
            createdAt: now,
          });
        }
      } else {
        workingMessages.push({
          id: `msg-u-${Date.now()}`,
          role: 'user',
          content: cleanPrompt,
          createdAt: now,
        });
      }

      const contents = workingMessages.slice(-14).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const { text: replyText, modelUsed } = await generateWithRetryAndFallback(ai, contents);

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

      return res.json({
        conversation: updatedConv,
        reply: assistantMsg,
        modelUsed,
      });
    }

    // Guest / visitor flow: stateless multi-turn using sanitized client history
    const safeHistory: AiChatMessage[] = Array.isArray(history)
      ? history
          .slice(-12)
          .filter(
            (m: any) =>
              m &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string' &&
              m.content.trim().length > 0
          )
          .map((m: any, idx: number) => ({
            id: typeof m.id === 'string' ? m.id : `guest-${idx}-${Date.now()}`,
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: sanitizeText(m.content, 4000),
            createdAt: typeof m.createdAt === 'string' ? m.createdAt : now,
          }))
      : [];

    const workingMessages = [...safeHistory];
    if (regenerate && workingMessages.length > 0) {
      if (workingMessages[workingMessages.length - 1].role === 'assistant') {
        workingMessages.pop();
      }
      if (workingMessages.length === 0 || workingMessages[workingMessages.length - 1].role !== 'user') {
        workingMessages.push({
          id: `msg-u-${Date.now()}`,
          role: 'user',
          content: cleanPrompt,
          createdAt: now,
        });
      }
    } else {
      const last = workingMessages[workingMessages.length - 1];
      if (!last || last.role !== 'user' || last.content !== cleanPrompt) {
        workingMessages.push({
          id: `msg-u-${Date.now()}`,
          role: 'user',
          content: cleanPrompt,
          createdAt: now,
        });
      }
    }

    const contents = workingMessages.slice(-14).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const { text: replyText, modelUsed } = await generateWithRetryAndFallback(ai, contents);

    const assistantMsg: AiChatMessage = {
      id: `msg-a-${Date.now()}`,
      role: 'assistant',
      content: replyText,
      createdAt: new Date().toISOString(),
    };

    dbService.incrementAiUsage();

    return res.json({
      conversation: {
        id: 'guest-session',
        userId: 'guest',
        title: workingMessages[0]?.content?.slice(0, 60) || cleanPrompt.slice(0, 60),
        messages: [...workingMessages, assistantMsg],
        createdAt: now,
        updatedAt: new Date().toISOString(),
      },
      reply: assistantMsg,
      modelUsed,
      ephemeral: true,
    });
  } catch (err: any) {
    console.error('Gemini API error:', err?.message || err);
    const parsed = parseGeminiUpstreamError(err);
    res.status(parsed.httpStatus).json({ error: parsed.uzbekMessage });
  }
});

export default router;
