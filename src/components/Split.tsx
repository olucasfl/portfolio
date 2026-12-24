import type { CSSProperties } from 'react';

/** Quebra o texto em letras para animar uma a uma, sem mexer no DOM por fora do React. */
export default function Split({ text, from = 0 }: { text: string; from?: number }) {
  let i = from;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
          <span key={w}>
            {w > 0 && ' '}
            <span className="word">
              {[...word].map((ch, c) => (
                <span key={c} className="char" style={{ '--i': i++ } as CSSProperties}>{ch}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
