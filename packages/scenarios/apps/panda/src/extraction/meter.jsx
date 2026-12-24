import { css, cva } from '../../styled-system/css';

const base = { padding: '2' };
const bar = cva({ base, variants: { isFull: { true: { color: 'accent' } } } });

export function DynamicMeter({ percent }) {
  // expect: warning @pandacss(no-dynamic-styling) -- No CSS exists for a width known only at run time.
  return <div className={css({ width: percent })} />;
}

export function MistypedMeter() {
  // expect: warning @pandacss(extraction-diagnostics) -- The config has no `hver` condition.
  return <div className={css({ _hver: { color: 'accent' } })} />;
}

export function VariableMeter({ percent }) {
  return <div className={css({ width: 'var(--percent)' })} style={{ '--percent': percent }} />;
}

export function VariantMeter({ isFull }) {
  return <div className={bar({ isFull })} />;
}

export function ConditionalMeter({ isActive }) {
  return <div className={css(base, isActive && { color: 'accent' })} />;
}
