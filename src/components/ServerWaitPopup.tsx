import { useEffect, useId, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

export function ServerWaitPopup({ show }: { show: boolean }) {
  return show ? <ServerWaitDialog /> : null;
}

function ServerWaitDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [seconds, setSeconds] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dismissed) return;

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1_000));
    }, 1_000);

    const syncDialog = () => {
      if (navigator.onLine === false) {
        if (dialog.open) dialog.close();
      } else if (!dialog.open) {
        dialog.showModal();
      }
    };

    function preventCancel(event: Event) {
      event.preventDefault();
    }

    dialog.addEventListener('cancel', preventCancel);
    window.addEventListener('online', syncDialog);
    window.addEventListener('offline', syncDialog);
    syncDialog();

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', syncDialog);
      window.removeEventListener('offline', syncDialog);
      dialog.removeEventListener('cancel', preventCancel);
      if (dialog.open) dialog.close();
    };
  }, [dismissed]);

  return (
    <dialog ref={dialogRef} className="server-wait-popup" aria-labelledby={titleId} aria-describedby={descriptionId}>
      <Loader2 size={28} className="spin-icon" aria-hidden="true" />
      <h2 id={titleId}>กำลังโหลดข้อมูลเกม</h2>
      <p id={descriptionId}>รอเซิร์ฟเวอร์ตื่นสักครู่ (ประมาณ 20–40 วินาที)</p>
      <p>{seconds} วินาที</p>
      {seconds >= 60 && (
        <button type="button" className="btn-ghost" onClick={() => setDismissed(true)}>
          ปิดและเล่นแบบไม่ใช้เน็ต
        </button>
      )}
    </dialog>
  );
}
