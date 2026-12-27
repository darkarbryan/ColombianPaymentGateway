/** Reads public frontend configuration. Only VITE_ variables are available in the browser. */
export function readEnv(source?: ImportMetaEnv): {
  apiUrl: string;
  widgetScriptUrl: string;
} {
  const env = source ?? readRuntimeEnv();
  const apiUrl = env.VITE_API_URL?.trim();
  if (!apiUrl) {
    throw new Error('VITE_API_URL is required');
  }
  return {
    apiUrl: apiUrl.replace(/\/$/, ''),
    widgetScriptUrl: env.VITE_WIDGET_SCRIPT_URL?.trim() ?? '',
  };
}

function readRuntimeEnv(): ImportMetaEnv {
  const viteEnv = import.meta.env;
  if (viteEnv?.VITE_API_URL) {
    return viteEnv;
  }

  // Jest does not inject import.meta.env. Vite leaves process undefined in the browser.
  const testEnv = (
    globalThis as {
      process?: { env?: { VITE_API_URL?: string; VITE_WIDGET_SCRIPT_URL?: string } };
    }
  ).process?.env;

  return {
    VITE_API_URL: testEnv?.VITE_API_URL ?? '',
    VITE_WIDGET_SCRIPT_URL: testEnv?.VITE_WIDGET_SCRIPT_URL ?? '',
  } as ImportMetaEnv;
}
