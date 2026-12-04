import { createElement } from 'react';

/* Text written by the hero's falling characters.

   <Decode> renders text one letter per span. useWriter() (hooks/useWriter.js)
   then gives every
   letter a digit of its own: it starts up in the swarm that falls out of the
   hero, drops down the page and lands exactly on its letter, which appears in
   its place. Everything is tied to the scroll position, so it runs backwards
   too. Each line is written as it rises through a fixed height on screen,
   left to right.

   Letters are hidden with a transparent colour, never removed, so the layout
   does not move. Screen readers get the plain text; with reduced motion
   nothing is hidden and nothing flies. */

export default function Decode({ as = 'p', text, className = '', ...rest }) {
  return createElement(
    as,
    { ...rest, className: `decode ${className}`.trim(), 'aria-label': text },
    [...text].map((ch, i) =>
      ch === ' ' ? (
        ' '
      ) : (
        // eslint-disable-next-line react/no-array-index-key
        <span className="decode__c" aria-hidden="true" key={i}>
          {ch}
        </span>
      )
    )
  );
}
