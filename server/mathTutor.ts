import type { MathOp } from '../shared/config';
import type { TutorReview } from '../shared/types';
import { formatNumber, type ServerQuestion } from './questionGenerator';

export interface TutorConfig {
  apiKey?: string;
  model: string;
}

const requestTimes: number[] = [];
const hourlyRequestLimit = 20;

const lessons: Record<MathOp, { title: string; symbol: string; guidance: string }> = {
  add: { title: 'การบวก', symbol: '+', guidance: 'การบวกคือเอาจำนวนมารวมกัน ลองแยกเป็นหลักหน่วย หลักสิบ และหลักร้อย เริ่มบวกจากขวา ถ้าได้สิบให้ทดไปหลักถัดไป' },
  sub: { title: 'การลบ', symbol: '−', guidance: 'การลบคือหาว่าเหลือเท่าไร เริ่มลบจากหลักหน่วย ถ้าตัวบนไม่พอ ให้ยืมจากหลักซ้าย แล้วตรวจด้วยการบวกผลลบกลับกับตัวลบ' },
  mul: { title: 'การคูณ', symbol: '×', guidance: 'การคูณคือการรวมกลุ่มที่มีจำนวนเท่ากัน ลองแตกตัวเลขเป็นหลักสิบกับหลักหน่วย คูณทีละส่วน แล้วนำผลมาบวกกัน' },
  div: { title: 'การหาร', symbol: '÷', guidance: 'การหารคือแบ่งให้เท่ากัน ลองหาว่าตัวหารคูณจำนวนใดแล้วได้ตัวตั้ง ผลคูณช่วยตรวจว่าคำตอบถูกต้อง' },
};

interface ChatResponse {
  choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
}

function reserveRequest(now: number): boolean {
  while (requestTimes.length && requestTimes[0] <= now - 60 * 60 * 1000) requestTimes.shift();
  if (requestTimes.length >= hourlyRequestLimit) return false;
  requestTimes.push(now);
  return true;
}

export async function reviewMistake(question: ServerQuestion, selectedAnswer: number, cfg: TutorConfig): Promise<TutorReview> {
  const lesson = lessons[question.op];
  const [left, right] = question.operands.map(formatNumber);
  const fallback: TutorReview = {
    question: question.question,
    equation: `${left} ${lesson.symbol} ${right} = ${formatNumber(question.answer)}`,
    selectedAnswer,
    correctAnswer: question.answer,
    lesson: lesson.title,
    explanation: lesson.guidance,
    source: 'lesson',
  };
  if (!cfg.apiKey || !reserveRequest(Date.now())) return fallback;

  try {
    // NVIDIA NIM speaks the OpenAI chat-completions format.
    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 500,
        temperature: 0.3,
        chat_template_kwargs: { enable_thinking: false }, // qwen thinks for 2–4 s otherwise; the answer is already known
        messages: [
          {
            role: 'system',
            content: 'อธิบายวิธีคิดเลขให้เด็ก ป.3 ด้วยภาษาไทยง่าย ๆ 2–3 ประโยค อิงบทเรียนและสมการที่เกมตรวจแล้ว ให้กำลังใจโดยไม่ดุเด็ก อย่าเดาว่าเด็กคิดอะไร อย่าเพิ่มตัวเลขหรือสมการอื่น ตอบเป็น JSON อย่างเดียว รูปแบบ {"correctAnswer": <จำนวนเต็ม>, "explanation": "<คำอธิบาย>"}',
          },
          {
            role: 'user',
            content: JSON.stringify({
              question: fallback.question,
              selectedAnswer,
              equation: fallback.equation,
              correctAnswer: question.answer,
              lesson: lesson.guidance,
            }),
          },
        ],
      }),
    });
    if (!response.ok) return fallback;

    const data = await response.json() as ChatResponse;
    const choice = data.choices?.[0];
    const raw = choice?.finish_reason === 'stop' ? choice.message?.content : undefined;
    const text = raw?.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1); // models sometimes wrap JSON in ``` fences
    if (!text) return fallback;

    const result = JSON.parse(text) as { correctAnswer?: number; explanation?: string } | null;
    const explanation = typeof result?.explanation === 'string' ? result.explanation.trim() : '';
    if (result?.correctAnswer !== question.answer || !explanation || explanation.length > 450) return fallback;

    return { ...fallback, explanation, source: 'ai' };
  } catch {
    return fallback;
  }
}
