import { useEffect, useState } from "react";

const PLAIN = "Secure, disposable email";
const ACCENT = "in seconds";
const TOTAL = PLAIN.length + 1 + ACCENT.length;
export const START_DELAY_MS = 2000;
export const REPEAT_MS = 45000;
const CHAR_MS = 95;

// Full text is always laid out (invisible) so typing never shifts the page.
export function TypewriterHeadline() {
  const [n, setN] = useState(TOTAL);

  useEffect(() => {
    let tick: ReturnType<typeof setInterval> | undefined;
    const type = () => {
      clearInterval(tick);
      let i = 0;
      setN(0);
      tick = setInterval(() => {
        i += 1;
        setN(i);
        if (i >= TOTAL) clearInterval(tick);
      }, CHAR_MS);
    };
    const start = setTimeout(() => {
      setN(0);
      type();
    }, START_DELAY_MS);
    const repeat = setInterval(type, REPEAT_MS);
    return () => {
      clearTimeout(start);
      clearInterval(repeat);
      clearInterval(tick);
    };
  }, []);

  const plain = PLAIN.slice(0, n);
  const accent = n > PLAIN.length + 1 ? ACCENT.slice(0, n - PLAIN.length - 1) : "";
  const typing = n < TOTAL;

  return (
    <h1
      aria-label={`${PLAIN} ${ACCENT}`}
      className="relative mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-6xl"
    >
      <span aria-hidden className="invisible">
        {PLAIN}
        <br className="hidden sm:block" /> <span className="whitespace-nowrap">{ACCENT}</span>
      </span>
      <span aria-hidden className="absolute inset-0">
        <span>
          {plain}
          {n <= PLAIN.length && <span className={`caret ${typing ? "" : "caret-idle"}`} />}
        </span>
        <br className="hidden sm:block" />{" "}
        <span className="whitespace-nowrap text-gradient">
          {accent}
          {n > PLAIN.length && <span className={`caret ${typing ? "" : "caret-idle"}`} />}
        </span>
      </span>
    </h1>
  );
}
