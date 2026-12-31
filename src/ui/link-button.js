// A shortcut: a word to press. The look comes from links.css; only one of them shows the brackets.
import { createElement as h } from 'react';

const parts = (text) => [
  h('i', { key: 1, 'aria-hidden': true }, '['),
  h('span', { key: 2 }, text),
  h('i', { key: 3, 'aria-hidden': true }, ']'),
];

export const LinkStill = ({ size = 'sm', children }) =>
  h('span', { className: `bl bl-${size} still` }, parts(children));

export function LinkButton({ size = 'sm', main, href, title, expanded, onClick, children }) {
  const props = { className: `bl bl-${size}${main ? ' lead' : ''}`, title, 'aria-expanded': expanded };
  return href
    ? h('a', { ...props, href, rel: 'noreferrer' }, parts(children))
    : h('button', { ...props, type: 'button', onClick }, parts(children));
}
