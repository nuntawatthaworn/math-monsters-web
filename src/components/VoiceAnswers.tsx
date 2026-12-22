import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { choiceLabel, parseVoiceAnswer } from '../voiceAnswers';
import './voiceAnswers.css';

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: () => void;
  onspeechstart: () => void;
  onresult: (event: { resultIndex: number; results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  abort(): void;
}

type Constructor = new () => Recognition;
type Props = {
  english?: boolean;
  // One slot per team. A missing or locked question cannot receive an answer.
  questions: ({ choices: readonly number[]; id?: number | string } | null | undefined)[];
  onAnswer: (team: number, index: number) => void;
};

export function VoiceAnswers({ english = false, questions, onAnswer }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const current = useRef({ questions, onAnswer });
  current.current = { questions, onAnswer };
  const example = `ทีม ${questions.length === 2 && questions[0] == null && questions[1] != null ? 2 : 1} ตอบ ${english ? 'เอ' : 'กอไก่'}`;

  useEffect(() => {
    if (!enabled) return;
    const browser = window as Window & { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor };
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    function fail(reason: string) {
      setMessage(reason);
      setEnabled(false);
    }
    if (!Speech) {
      fail('เบราว์เซอร์นี้ไม่รองรับเสียง ใช้การแตะตอบได้');
      return;
    }

    let stopped = false;
    let timer: number;
    let recognition: Recognition | undefined;
    let emptyStarts = 0;
    function listen() {
      if (stopped || !Speech) return;
      try {
        const mic = new Speech();
        recognition = mic;
        mic.lang = 'th-TH';
        mic.continuous = false;
        mic.interimResults = false;
        let snapshot = current.current.questions;
        let received = false;
        mic.onstart = () => {
          if (!stopped) setMessage((previous) => previous === 'กำลังเปิดไมค์…' ? '' : previous);
        };
        mic.onspeechstart = () => { snapshot = current.current.questions; };
        mic.onresult = (event) => {
          const result = event.results[event.resultIndex];
          if (stopped || received || !result?.isFinal) return;
          received = true;
          emptyStarts = 0;
          const command = parseVoiceAnswer(result[0].transcript, english);
          if (!command) {
            setMessage('ฟังไม่ชัด ลองพูดอีกครั้ง');
            return;
          }
          const { team, index } = command;
          const question = current.current.questions[team - 1];
          const initial = snapshot[team - 1];
          if (!question || !initial || (initial.id ?? initial) !== (question.id ?? question) || index >= question.choices.length) {
            setMessage(`ทีม ${team} ยังตอบไม่ได้`);
            return;
          }
          current.current.onAnswer(team, index);
          setMessage(`ทีม ${team} ตอบ ${choiceLabel(index, english)}`);
        };
        mic.onerror = ({ error }) => {
          if (stopped || error === 'no-speech') return;
          stopped = true;
          if (error === 'not-allowed' || error === 'service-not-allowed') fail('กรุณาอนุญาตใช้ไมโครโฟน');
          else if (error === 'network') fail('ตรวจสอบอินเทอร์เน็ตแล้วเปิดไมค์อีกครั้ง');
          else fail('เปิดไมค์ไม่ได้ ใช้การแตะตอบได้');
        };
        const started = Date.now();
        mic.onend = () => {
          if (stopped) return;
          emptyStarts = !received && Date.now() - started < 1000 ? emptyStarts + 1 : 0;
          if (emptyStarts >= 3) return fail('ไมค์หยุดทำงาน ลองเปิดอีกครั้ง');
          timer = window.setTimeout(listen, 200);
        };
        mic.start();
      } catch {
        fail('เปิดไมค์ไม่ได้ ใช้การแตะตอบได้');
      }
    }
    function hide() {
      if (document.hidden) {
        stopped = true;
        setEnabled(false);
        setMessage('');
      }
    }
    listen();
    document.addEventListener('visibilitychange', hide);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', hide);
      window.clearTimeout(timer);
      recognition?.abort();
    };
  }, [enabled, english]);

  return (
    <div className="voice-answers">
      <button type="button" aria-pressed={enabled} onClick={() => {
        setMessage(enabled ? '' : 'กำลังเปิดไมค์…');
        setEnabled(!enabled);
      }}>
        {enabled ? <MicOff size={18} /> : <Mic size={18} />}
        {enabled ? 'ปิดไมค์' : 'ตอบด้วยเสียง'}
      </button>
      <span role="status">{message || (enabled ? `ลองพูด “${example}”` : '')}</span>
    </div>
  );
}
