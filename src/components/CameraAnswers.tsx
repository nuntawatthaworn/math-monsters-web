import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';
import { choiceLabel } from '../choiceLabel';
import './cameraAnswers.css';

type AnswerProps = {
  singleTeam?: number;
  questions: ({ choices: readonly number[]; id?: number | string } | null | undefined)[];
  onAnswer: (team: number, index: number) => void;
};

type Point = { x: number; y: number };
type Detector = Awaited<ReturnType<typeof import('./handDetector').createHandDetector>>;
type Reading = { label: string; progress: number };
const idle = { label: 'ชูนิ้ว', progress: 0 };

// Count the four upright fingers. The thumb stays tucked against the palm.
function countFingers(hand: Point[]) {
  const palm = hand[0].y - hand[9].y;
  if (palm < 0.045) return 0;
  let count = 0;
  for (const base of [5, 9, 13, 17]) {
    const joint = hand[base + 1];
    const tip = hand[base + 3];
    if (joint.y < hand[base].y && tip.y < joint.y - palm * 0.22) count++;
    else if (tip.y < joint.y) return 0; // A partially raised finger is ambiguous.
  }
  const palmWidth = Math.abs(hand[5].x - hand[17].x);
  const thumbSpread = Math.abs(hand[4].x - hand[5].x);
  if (count === 4 && palmWidth > 0.04 && thumbSpread > palmWidth * 0.8) return 0;
  return count;
}

function createTracker() {
  let held = 0;
  let since = 0;
  let previous: unknown;
  let releaseRequired = false;
  let loweredAt = 0;
  let lastFrame = 0;
  return (hands: Point[][], question: AnswerProps['questions'][number], now: number,
    answer: (index: number) => void): Reading => {
    const count = hands.length === 1 ? countFingers(hands[0]) : 0;
    const key = question?.id ?? question;
    if (now - lastFrame > 450 || previous !== key) held = 0;
    lastFrame = now;
    previous = key;
    if (releaseRequired) {
      if (hands.length && (hands.length > 1 || count)) loweredAt = 0;
      else if (!loweredAt) loweredAt = now;
      if (!loweredAt || now - loweredAt < 350) return { label: 'ลดมือ', progress: 1 };
      releaseRequired = false;
    }
    if (!question || count !== held) {
      held = question ? count : 0;
      since = now;
    }
    if (!question) return { label: 'รอ', progress: 0 };
    if (hands.length > 1) return { label: 'ใช้มือเดียว', progress: 0 };
    if (!count) return idle;
    if (count > question.choices.length) return { label: 'ไม่มีข้อนี้', progress: 0 };
    const progress = Math.min(1, (now - since) / 1000);
    if (progress >= 1) {
      releaseRequired = true;
      loweredAt = 0;
      held = 0;
      answer(count - 1);
    }
    return { label: `${count} → ${choiceLabel(count - 1)}`, progress };
  };
}

export function CameraAnswers({ questions, onAnswer, singleTeam }: AnswerProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [readings, setReadings] = useState<Reading[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const current = useRef({ questions, onAnswer });
  current.current = { questions, onAnswer };
  const solo = singleTeam ?? (questions.length === 1 ? 1 : 0);

  useEffect(() => {
    const preview = video.current;
    if (!open || !preview) return;
    let cancelled = false;
    let stream: MediaStream | undefined;
    let detector: Detector | undefined;
    let timer: number;
    const teams = solo ? [solo] : [1, 2];
    const trackers = teams.map(() => createTracker());

    function fail(message: string) {
      if (cancelled) return;
      setError(message);
      setOpen(false);
    }

    function scan() {
      if (cancelled || !detector || !preview) return;
      try {
        const hands = preview.readyState >= 2 ? detector.detect(preview) : null;
        if (hands) {
          const now = performance.now();
          const { questions, onAnswer } = current.current;
          setReadings(teams.map((team, i) => {
            // The preview is mirrored. Ignore palms straddling the center line.
            const region = solo ? hands : hands.filter(hand => team === 1 ? hand[9].x > 0.53 : hand[9].x < 0.47);
            return trackers[i](region, questions[team - 1], now, index => onAnswer(team, index));
          }));
        }
        timer = window.setTimeout(scan, 80);
      } catch {
        fail('อ่านภาพไม่ได้ ลองเปิดกล้องใหม่');
      }
    }

    async function start() {
      if (!preview || !navigator.mediaDevices?.getUserMedia) return fail('เบราว์เซอร์นี้เปิดกล้องไม่ได้');
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        stream.getTracks().forEach(track => { track.onended = () => fail('กล้องหยุดทำงาน'); });
        preview.srcObject = stream;
        await preview.play();
      } catch (cause) {
        fail(cause instanceof DOMException && cause.name === 'NotAllowedError'
          ? 'กรุณาอนุญาตให้เว็บไซต์ใช้กล้อง' : 'เปิดกล้องไม่ได้ ตรวจสอบการเชื่อมต่อกล้อง');
        return;
      }
      if (cancelled) return;
      try {
        const { createHandDetector } = await import('./handDetector');
        if (cancelled) return;
        detector = await createHandDetector();
        if (cancelled) detector.close();
        else scan();
      } catch {
        fail('โหลดระบบนับนิ้วไม่ได้ ลองเปิดกล้องอีกครั้ง');
      }
    }
    function hide() {
      if (document.hidden) setOpen(false);
    }
    void start();
    document.addEventListener('visibilitychange', hide);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', hide);
      window.clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
      preview.srcObject = null;
      detector?.close();
    };
  }, [open, solo]);

  return (
    <div className="camera-answers">
      <button type="button" aria-pressed={open} onClick={() => {
        setError('');
        setReadings([]);
        setOpen(!open);
      }}>
        {open ? <CameraOff size={18} /> : <Camera size={18} />}
        {open ? 'ปิดกล้อง' : 'ยกนิ้วตอบ'}
      </button>
      {error && <span role="alert">{error}</span>}
      {open && (
        <aside className="hand-preview" aria-label="ภาพตัวอย่างกล้อง">
          <video ref={video} muted playsInline />
          <div className="hand-zones">
            {readings.map((reading, i) => (
              <div key={i}>
                <b>ทีม {solo || i + 1}</b>
                <strong>{reading.label}</strong>
                <progress max={1} value={reading.progress} aria-label={`ยืนยันทีม ${solo || i + 1}`} />
              </div>
            ))}
          </div>
          <div>{readings.length ? 'พับนิ้วโป้ง · ชู 1–4 นิ้ว ค้าง 1 วิ' : 'กำลังโหลดระบบนับนิ้ว…'}</div>
        </aside>
      )}
    </div>
  );
}
