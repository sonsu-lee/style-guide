// expect: error eslint(no-restricted-imports) -- v8 removed react-router-dom.
import { Link } from 'react-router-dom';

export const link = Link;
