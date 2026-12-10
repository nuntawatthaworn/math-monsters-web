// ภาพประกอบโจทย์: ของ 1–2 ชิ้นเป็นไอคอนใต้โจทย์ หรือไม้บรรทัดที่วางของยาว mm มิลลิเมตรทับครึ่งสนามของทีม
// dials: เครื่องชั่งหน้าปัดกลมพร้อมตัวอักษรและความจุ (บทที่ 10.2 เลือกเครื่องชั่ง)
// dial: หน้าปัดมีเข็มชี้น้ำหนัก grams กรัม (บทที่ 10.1 อ่านเข็ม) เข็มต้องตรงกับคำตอบ
export type QuestionArt =
  | { kind: 'ruler'; item: string; mm: number }
  | { kind: 'items'; items: string[] }
  | { kind: 'dials'; dials: readonly { letter: string; capacity: string }[] }
  | { kind: 'dial'; grams: number }
  | { kind: 'digital'; grams: number }; // จอดิจิทัลแสดงกิโลกรัมทศนิยมหนึ่งตำแหน่ง (10.1)
