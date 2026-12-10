import { CONFIG, OP_META, type MathOp } from '../../shared/config';
import { topicOperations, topicSubtopics, TUG_TOPICS, type QuestionFormat, type TopicId, type TugQuestionSettings } from './tugQuestions';

// ตั้งค่าโจทย์ชุดเดียวกันของชักกะเย่อและ Math Monsters (ใช้ class ของ tug-of-war.css ทั้งคู่)
export function QuestionSettings({ value, onChange }: { value: TugQuestionSettings; onChange: (next: TugQuestionSettings) => void }) {
  const { topic, operations, format, subtopics } = value;
  const availableOps = topicOperations(topic);
  const availableSubtopics = topicSubtopics(topic);

  return (
    <div className="question-settings">
      <label className="tug-setting">
        หัวข้อคณิตศาสตร์ ป.3
        <select value={topic} onChange={(event) => {
          const id = event.target.value as TopicId;
          onChange({ ...value, topic: id, operations: topicOperations(id), subtopics: topicSubtopics(id).map((subtopic) => subtopic.id) });
        }}>
          <option value="practice">{TUG_TOPICS[0].label}</option>
          {[TUG_TOPICS.slice(1, 8), TUG_TOPICS.slice(8)].map((chapters, volume) => (
            <optgroup key={volume} label={`เล่ม ${volume + 1}`}>
              {chapters.map((chapter, index) => (
                <option key={chapter.id} value={chapter.id}>{`บทที่ ${index + (volume ? 8 : 1)} ${chapter.label}`}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {availableSubtopics.length > 0 && (
        <fieldset>
          <legend>หัวข้อย่อย</legend>
          {availableSubtopics.map(({ id, label }) => {
            const checked = subtopics.includes(id);
            return (
              <label className="tug-check" key={id}>
                <input type="checkbox" checked={checked} disabled={checked && subtopics.length === 1}
                  onChange={() => onChange({ ...value, subtopics: checked ? subtopics.filter((item) => item !== id) : [...subtopics, id] })} />
                {label}
              </label>
            );
          })}
        </fieldset>
      )}
      {availableOps.length > 0 && (
        <>
          <label className="tug-setting">
            ประเภทโจทย์
            <select value={format} onChange={(event) => onChange({ ...value, format: event.target.value as QuestionFormat })}>
              <option value="equation">ประโยคสัญลักษณ์</option>
              <option value="word">โจทย์ปัญหา</option>
              <option value="both">สุ่มทั้งสองแบบ</option>
            </select>
          </label>
          <fieldset>
            <legend>หมวดคำนวณ</legend>
            <div className="tug-modes">
              {CONFIG.QUESTION_OPS.map((op: MathOp) => (
                <button
                  className="btn-chip" key={op} aria-pressed={operations.includes(op)}
                  disabled={!availableOps.includes(op) || (operations.length === 1 && operations.includes(op))}
                  onClick={() => onChange({ ...value, operations: operations.includes(op) ? operations.filter((item) => item !== op) : [...operations, op] })}
                >{OP_META[op].symbol} {OP_META[op].label}</button>
              ))}
            </div>
          </fieldset>
        </>
      )}
    </div>
  );
}
