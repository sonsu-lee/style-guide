import { css, cva, cx } from '../../styled-system/css';

const button = cva({ base: { color: 'ink', padding: '2' } });
const label = css({ color: 'ink' });

export function PrimaryButton() {
  // expect: error sonsu-lee(no-panda-class-conflict) -- The recipe color can win over the override.
  return <button className={cx(button(), css({ color: 'accent' }))}>Save</button>;
}

export function ActiveLabel({ isActive }) {
  // expect: error sonsu-lee(no-panda-class-conflict) -- The active color can lose to the base color.
  return <span className={cx(label, isActive && css({ color: 'accent' }))}>Active</span>;
}

export function MergedButton() {
  // Panda extracts this merge. The upstream rule reports it anyway.
  // expect: warning @pandacss(no-dynamic-styling) -- The rule cannot read a recipe's raw() styles.
  return <button className={css(button.raw(), { color: 'accent' })}>Save</button>;
}

export function WideButton({ className }) {
  return <button className={cx(button(), css({ width: '100%' }), className)}>Save</button>;
}
