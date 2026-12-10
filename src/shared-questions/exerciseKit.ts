import type { TugQuestion } from './tugQuestions';

// ตัวช่วยสำหรับเขียนตัวสร้างโจทย์ (แยกไฟล์เพื่อให้ไฟล์หัวข้อย่อยใช้ได้โดยไม่ import วนกับ tugQuestions.ts)
export type Exercise = Omit<TugQuestion, 'choices'>;

const numbers = new Intl.NumberFormat('en-US');
export const formatTugNumber = (n: number) => numbers.format(n);
export const random = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export const pick = <T>(items: readonly T[]) => items[random(0, items.length - 1)];

export function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = random(0, i);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
