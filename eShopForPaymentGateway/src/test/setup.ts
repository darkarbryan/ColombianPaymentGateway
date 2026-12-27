import { TextDecoder, TextEncoder } from 'node:util';
import '@testing-library/jest-dom';

Object.assign(globalThis, { TextDecoder, TextEncoder });
process.env.VITE_API_URL = 'http://localhost:3000';
window.localStorage.clear();
