import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ typescript: false, react: true, browser: true, panda: true }));
