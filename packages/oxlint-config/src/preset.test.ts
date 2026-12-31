import { describe, expect, it } from 'vitest';

import { nextjs } from './configs/nextjs.ts';
import { reactRouter } from './configs/react-router.ts';
import { react } from './configs/react.ts';
import { xstate } from './configs/xstate.ts';
import { preset } from './preset.ts';

describe('preset', () => {
  it('keeps the default ignores when the user adds more', () => {
    const config = preset({ ignores: ['gen/**'] }, { ignorePatterns: ['tmp/**'] });

    expect(config.ignorePatterns).toEqual([
      '**/dist/**',
      '**/coverage/**',
      '**/*.astro',
      'gen/**',
      'tmp/**',
    ]);
  });

  it('places user extends after the preset configs so they take precedence', () => {
    const userBase = { rules: { 'no-console': 'error' as const } };
    const config = preset({}, { extends: [userBase] });

    expect(config.extends?.at(-1)).toBe(userBase);
  });

  it('keeps root rules from the user', () => {
    const config = preset({}, { rules: { 'no-console': 'off' } });

    expect(config.rules).toEqual({ 'no-console': 'off' });
  });

  it('keeps root plugins from the user', () => {
    const config = preset({}, { plugins: ['jsdoc'] });

    expect(config.plugins).toEqual(['jsdoc']);
  });

  it('merges env by key over the profile environments, and user values win', () => {
    const config = preset({ node: true, browser: true }, { env: { browser: false, jest: true } });

    expect(config.env).toEqual({ node: true, browser: false, jest: true });
  });

  it('enables type-aware linting unless TypeScript or type-aware linting is turned off', () => {
    expect(preset().options?.typeAware).toBe(true);
    expect(preset({ typescript: false }).options?.typeAware).toBe(false);
    expect(preset({ typeAware: false }).options?.typeAware).toBe(false);
    expect(preset({}, { options: { typeAware: false } }).options?.typeAware).toBe(false);
  });

  it('applies the same profiles when userConfig sets typeAware as when options do', () => {
    // The typeAware profile turns off core rules that tsgolint replaces, so it must follow the
    // value that decides whether tsgolint runs.
    expect(preset({}, { options: { typeAware: false } })).toEqual(preset({ typeAware: false }));
    expect(preset({ typeAware: false }, { options: { typeAware: true } })).toEqual(
      preset({ typeAware: true }),
    );
  });

  it('validates the effective typeAware value from either argument', () => {
    expect(() => preset({ typescript: false }, { options: { typeAware: true } })).toThrow(
      /typescript/u,
    );
    expect(
      preset({ typescript: false, typeAware: true }, { options: { typeAware: false } }),
    ).toEqual(preset({ typescript: false, typeAware: false }));
  });

  it('loads React with Next.js', () => {
    expect(preset({ nextjs: true }).extends).toEqual(expect.arrayContaining([react, nextjs(true)]));
    expect(() => preset({ nextjs: true, react: false })).toThrow(/react/u);
  });

  it('loads the Query plugin and React only when requested', () => {
    expect(preset({ tanstackQuery: true }).extends).toContain(react);
    expect(() => preset({ tanstackQuery: true, react: false })).toThrow(/react/u);
    expect(JSON.stringify(preset().extends)).not.toContain('@tanstack/query');
  });

  it('enables XState without React', () => {
    const config = preset({ xstate: true });
    expect(config.extends).toContain(xstate);
    expect(config.extends).not.toContain(react);
  });

  it('loads Panda CSS without React', () => {
    const config = preset({ panda: true });

    expect(JSON.stringify(config.extends)).toContain('@pandacss');
    expect(config.extends).not.toContain(react);
    expect(JSON.stringify(preset().extends)).not.toContain('@pandacss');
  });

  it('loads TanStack Router without React', () => {
    const config = preset({ tanstackRouter: true });

    expect(JSON.stringify(config.extends)).toContain('@tanstack/router');
    expect(config.extends).not.toContain(react);
    expect(JSON.stringify(preset().extends)).not.toContain('@tanstack/router');
  });

  it('loads the React Router profile without React', () => {
    const config = preset({ reactRouter: true });

    expect(config.extends).toContain(reactRouter);
    expect(config.extends).not.toContain(react);
    expect(JSON.stringify(preset().extends)).not.toContain('react-router-dom');
  });

  it('rejects turning off a profile that another option needs', () => {
    expect(() => preset({ typeAware: true, typescript: false })).toThrow(/typescript/u);
    expect(() => preset({ nestjs: true, typescript: false })).toThrow(/typescript/u);
    expect(() => preset({ nestjs: true, node: false })).toThrow(/node/u);
    expect(() => preset({ nestjs: true, server: false })).toThrow(/server/u);
    expect(() => preset({ cdk: true, node: false })).toThrow(/node/u);
  });

  it('loads the server profile with NestJS and without Node when asked', () => {
    const serverConfig = preset({ nestjs: true }).extends?.find(
      (config) => config.rules?.['no-await-in-loop'] === 'warn',
    );
    expect(serverConfig).not.toBeUndefined();
    expect(() => preset({ server: true, typescript: false })).not.toThrow();
    expect(preset({ server: true }).env).toEqual({});
  });
});
