import { Button } from '@mui/material';

function Banner({ content }) {
  return <p>{content}</p>;
}

function Callout({ content }) {
  return <aside>{content}</aside>;
}

// With `jsxFramework` set, Panda reads style props such as `content` and `css` on any component.
export function Greeting() {
  // expect: error @pandacss(no-invalid-token-paths) -- The placeholder is text, not a token.
  return <Banner content="Hello {user.name}" />;
}

export function MutedButton() {
  // expect: error @pandacss(no-invalid-nesting) -- The object goes to Emotion, not to Panda.
  return <Button css={{ ':hover': { opacity: 0.8 } }}>Later</Button>;
}

// `jsxMatchTag` in the Panda config excludes this component.
export function Reminder() {
  return <Callout content="Hello {user.name}" />;
}
