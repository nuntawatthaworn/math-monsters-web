import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { answerColors, choiceLabel, parseVoiceAnswer } from '../voiceAnswers';
import { soundManager } from '../engine/soundManager';
import { CameraAnswers } from './CameraAnswers';
import './voiceAnswers.css';

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: () => void;
  onspeechstart: () => void;
  onresult: (event: { resultIndex: number; results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  abort(): void;
}

type Constructor = new () => Recognition;
export type AnswerProps = {
  singleTeam?: number;
  // One slot per team. A missing or locked question cannot receive an answer.
  questions: ({ choices: readonly number[]; id?: number | string } | null | undefined)[];
  onAnswer: (team: number, index: number) => void;
};

export function VoiceAnswers({ questions, onAnswer, singleTeam }: AnswerProps) {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const current = useRef({ questions, onAnswer });
  current.current = { questions, onAnswer };
  const example = `ทีม ${questions.length === 2 && questions[0] == null && questions[1] != null ? 2 : 1} แดง`;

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
    let pending: number;
    soundManager.setVoiceListening(true);
    let recognition: Recognition | undefined;
    let emptyStarts = 0;
    function listen() {
      if (stopped || !Speech) return;
      try {
        const mic = new Speech();
        recognition = mic;
        mic.lang = 'th-TH';
        mic.continuous = false;
        mic.interimResults = true;
        mic.maxAlternatives = 4;
        let snapshot = current.current.questions;
        let received = false;
        let candidate = '';
        mic.onstart = () => {
          if (!stopped) setMessage((previous) => previous === 'กำลังเปิดไมค์…' ? '' : previous);
        };
        mic.onspeechstart = () => {
          if (stopped || received) return;
          snapshot = current.current.questions;
          setMessage('กำลังฟัง…');
        };
        function submit(command: NonNullable<ReturnType<typeof parseVoiceAnswer>>) {
          if (stopped || received || recognition !== mic) return;
          received = true;
          emptyStarts = 0;
          const { team, index } = command;
          const question = current.current.questions[team - 1];
          const initial = snapshot[team - 1];
          if (!question || !initial || (initial.id ?? initial) !== (question.id ?? question) || index >= question.choices.length) {
            setMessage(`ทีม ${team} ยังตอบไม่ได้`);
            return;
          }
          current.current.onAnswer(team, index);
          setMessage(`ทีม ${team} ตอบ ${choiceLabel(index)} สี${answerColors[index]}`);
        }
        mic.onresult = (event) => {
          if (stopped || received || recognition !== mic) return;
          const results = Array.from(event.results);
          const transcript = results.map(result => result[0].transcript).join(' ').trim();
          const final = results.every(result => result.isFinal);
          let command = parseVoiceAnswer(transcript);
          if (!command && final && results.length === 1) {
            const matches = Array.from(results[0], alt => parseVoiceAnswer(alt.transcript)).filter(Boolean);
            const first = matches[0];
            if (first && matches.every(item => item?.team === first.team && item.index === first.index)) command = first;
          }
          const nextCandidate = command ? `${command.team}-${command.index}` : '';
          if (!final && nextCandidate && candidate === nextCandidate) return;
          window.clearTimeout(pending);
          candidate = nextCandidate;
          if (command && final) {
            submit(command);
            return;
          }
          setMessage(final ? `ได้ยิน “${transcript.slice(0, 38)}” ลองอีกครั้ง` : transcript.slice(0, 38));
          // Background music can keep the speech service waiting for silence.
          // Only accept a complete command that stays stable through the pause.
          if (command) {
            const stable = command;
            pending = window.setTimeout(() => {
              submit(stable);
              mic.abort();
            }, 500);
          }
        };
        mic.onerror = ({ error }) => {
          if (stopped || recognition !== mic || error === 'aborted') return;
          if (error === 'no-speech') {
            setMessage('ไม่ได้ยินเสียง ลองพูดใกล้ไมค์');
            return;
          }
          stopped = true;
          if (error === 'not-allowed' || error === 'service-not-allowed') fail('กรุณาอนุญาตใช้ไมโครโฟน');
          else if (error === 'network') fail('ตรวจสอบอินเทอร์เน็ตแล้วเปิดไมค์อีกครั้ง');
          else fail('เปิดไมค์ไม่ได้ ใช้การแตะตอบได้');
        };
        const started = Date.now();
        mic.onend = () => {
          if (stopped || recognition !== mic) return;
          window.clearTimeout(pending);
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
      window.clearTimeout(pending);
      soundManager.setVoiceListening(false);
      recognition?.abort();
    };
  }, [enabled]);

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
      <CameraAnswers questions={questions} onAnswer={onAnswer} singleTeam={singleTeam} />
    </div>
  );
}
