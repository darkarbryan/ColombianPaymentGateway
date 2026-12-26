/** Reads public frontend configuration. Only VITE_ variables are available in the browser. */
export function readEnv(source?: ImportMetaEnv): { apiUrl: string } {
  const apiUrl = (source ?? readRuntimeEnv()).VITE_API_URL?.trim();
  if (!apiUrl) {
    throw new Error('VITE_API_URL is required');
  }
  return { apiUrl: apiUrl.replace(/\/$/, '') };
}

function readRuntimeEnv(): ImportMetaEnv {
  const viteEnv = import.meta.env;
  if (viteEnv?.VITE_API_URL) {
    return viteEnv;
  }

  // Jest does not inject import.meta.env. Vite leaves process undefined in the browser.
  const testApiUrl = (
    globalThis as { process?: { env?: { VITE_API_URL?: string } } }
  ).process?.env?.VITE_API_URL;

  return { VITE_API_URL: testApiUrl ?? '' } as ImportMetaEnv;
}
