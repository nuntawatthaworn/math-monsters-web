// ภาพประกอบโจทย์: ของ 1–2 ชิ้นเป็นไอคอนใต้โจทย์ หรือไม้บรรทัดที่วางของยาว mm มิลลิเมตรทับครึ่งสนามของทีม
export type QuestionArt = { kind: 'ruler'; item: string; mm: number } | { kind: 'items'; items: string[] };
