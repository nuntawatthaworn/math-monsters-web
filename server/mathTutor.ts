import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import type { MathOp } from '../shared/config';
import type { TutorReview } from '../shared/types';
import { formatNumber, type ServerQuestion } from './questionGenerator';

const localEnv = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {};
const apiKey = process.env.OPENAI_API_KEY?.trim() || localEnv.OPENAI_API_KEY?.trim();
const model = process.env.OPENAI_TUTOR_MODEL?.trim() || localEnv.OPENAI_TUTOR_MODEL?.trim() || 'gpt-5-mini';
const requestTimes: number[] = [];
const hourlyRequestLimit = 20;

const lessons: Record<MathOp, { title: string; symbol: string; guidance: string }> = {
  add: { title: 'การบวก', symbol: '+', guidance: 'การบวกคือเอาจำนวนมารวมกัน ลองแยกเป็นหลักหน่วย หลักสิบ และหลักร้อย เริ่มบวกจากขวา ถ้าได้สิบให้ทดไปหลักถัดไป' },
  sub: { title: 'การลบ', symbol: '−', guidance: 'การลบคือหาว่าเหลือเท่าไร เริ่มลบจากหลักหน่วย ถ้าตัวบนไม่พอ ให้ยืมจากหลักซ้าย แล้วตรวจด้วยการบวกผลลบกลับกับตัวลบ' },
  mul: { title: 'การคูณ', symbol: '×', guidance: 'การคูณคือการรวมกลุ่มที่มีจำนวนเท่ากัน ลองแตกตัวเลขเป็นหลักสิบกับหลักหน่วย คูณทีละส่วน แล้วนำผลมาบวกกัน' },
  div: { title: 'การหาร', symbol: '÷', guidance: 'การหารคือแบ่งให้เท่ากัน ลองหาว่าตัวหารคูณจำนวนใดแล้วได้ตัวตั้ง ผลคูณช่วยตรวจว่าคำตอบถูกต้อง' },
};

interface OpenAiResponse {
  status?: string;
  output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}

function reserveRequest(now: number): boolean {
  while (requestTimes.length && requestTimes[0] <= now - 60 * 60 * 1000) requestTimes.shift();
  if (requestTimes.length >= hourlyRequestLimit) return false;
  requestTimes.push(now);
  return true;
}

export async function reviewMistake(question: ServerQuestion, selectedAnswer: number): Promise<TutorReview> {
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
  if (!apiKey || !reserveRequest(Date.now())) return fallback;

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model,
        store: false,
        max_output_tokens: 500,
        reasoning: { effort: 'low' },
        instructions: 'อธิบายวิธีคิดเลขให้เด็ก ป.3 ด้วยภาษาไทยง่าย ๆ 2–3 ประโยค อิงบทเรียนและสมการที่เกมตรวจแล้ว ให้กำลังใจโดยไม่ดุเด็ก อย่าเดาว่าเด็กคิดอะไร อย่าเพิ่มตัวเลขหรือสมการอื่น',
        input: JSON.stringify({
          question: fallback.question,
          selectedAnswer,
          equation: fallback.equation,
          correctAnswer: question.answer,
          lesson: lesson.guidance,
        }),
        text: {
          format: {
            type: 'json_schema', name: 'math_review', strict: true,
            schema: {
              type: 'object', additionalProperties: false,
              properties: { correctAnswer: { type: 'integer' }, explanation: { type: 'string' } },
              required: ['correctAnswer', 'explanation'],
            },
          },
        },
      }),
    });
    if (!response.ok) return fallback;

    const data = await response.json() as OpenAiResponse;
    if (data.status !== 'completed') return fallback;
    const output = data.output?.find((item) => item.type === 'message')?.content;
    const text = output?.find((item) => item.type === 'output_text')?.text;
    if (!text || output?.some((item) => item.type === 'refusal')) return fallback;

    const result = JSON.parse(text) as { correctAnswer?: number; explanation?: string } | null;
    const explanation = typeof result?.explanation === 'string' ? result.explanation.trim() : '';
    if (result?.correctAnswer !== question.answer || !explanation || explanation.length > 450) return fallback;

    return { ...fallback, explanation, source: 'ai' };
  } catch {
    return fallback;
  }
}
