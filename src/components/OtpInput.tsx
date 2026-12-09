'use client';

import { useRef, useState } from 'react';

export default function OtpInput({ length = 6, onChange }: { length?: number; onChange: (v: string) => void }) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  // Self-contained fixed-length model so positions never collapse/shift.
  const [slots, setSlots] = useState<string[]>(() => Array(length).fill(''));

  const commit = (arr: string[]) => {
    setSlots(arr);
    onChange(arr.join(''));
  };

  const setChar = (i: number, c: string) => {
    const arr = [...slots];
    arr[i] = c;
    commit(arr);
  };

  const handleChange = (i: number, raw: string) => {
    const c = raw.replace(/\D/g, '').slice(-1);
    if (!c) return;
    setChar(i, c);
    if (i < length - 1) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (slots[i]) {
        setChar(i, '');
      } else if (i > 0) {
        setChar(i - 1, '');
        refs.current[i - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
  };

  const handlePaste = (i: number, e: React.ClipboardEvent) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').split('');
    if (!digits.length) return;
    const arr = [...slots];
    let pos = i;
    for (const d of digits) {
      if (pos >= length) break;
      arr[pos] = d;
      pos += 1;
    }
    commit(arr);
    refs.current[Math.min(pos, length - 1)]?.focus();
  };

  return (
    <div className="flex gap-2 sm:gap-3 justify-between">
      {slots.map((digit, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el; }}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={`Digit ${i + 1} of ${length}`}
          maxLength={1}
          value={digit}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={e => handlePaste(i, e)}
          className="w-full aspect-square min-w-0 text-center text-xl sm:text-2xl font-bold rounded-xl border-2
                     border-default bg-card text-primary transition-all duration-150
                     focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-glow)]"
        />
      ))}
    </div>
  );
}
