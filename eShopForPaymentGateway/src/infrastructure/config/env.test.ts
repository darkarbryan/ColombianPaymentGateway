import { readEnv } from './env';

describe('readEnv', () => {
  it('returns the api url without a trailing slash', () => {
    expect(
      readEnv({ VITE_API_URL: 'http://localhost:3000/' } as ImportMetaEnv),
    ).toEqual({
      apiUrl: 'http://localhost:3000',
      widgetScriptUrl: '',
    });
  });

  it('rejects a missing api url', () => {
    expect(() => readEnv({ VITE_API_URL: '  ' } as ImportMetaEnv)).toThrow(
      'VITE_API_URL is required',
    );
  });

  it('reads the api url from the test environment when Vite env is absent', () => {
    expect(readEnv()).toEqual({
      apiUrl: 'http://localhost:3000',
      widgetScriptUrl: '',
    });
  });
});
