import { readEnv } from '../config/env';
import type {
  PaymentWidget,
  WidgetCheckoutInput,
  WidgetCheckoutResult,
} from './payment-widget';

type WidgetCheckoutInstance = {
  open(callback: (result: { transaction?: { id?: string } }) => void): void;
};

type WidgetCheckoutConstructor = new (config: {
  currency: string;
  amountInCents: number;
  reference: string;
  publicKey: string;
  signature: { integrity: string };
  expirationTime: string;
  taxInCents: { vat: number };
}) => WidgetCheckoutInstance;

declare global {
  interface Window {
    WidgetCheckout?: WidgetCheckoutConstructor;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadWidgetScript(scriptUrl: string): Promise<void> {
  if (window.WidgetCheckout) {
    return Promise.resolve();
  }
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = scriptUrl;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('Widget script failed to load'));
      };
      document.body.appendChild(script);
    });
  }
  return scriptPromise;
}

/** Opens the hosted card widget and resolves with the transaction id, if any. */
export const browserPaymentWidget: PaymentWidget = {
  async open(input: WidgetCheckoutInput): Promise<WidgetCheckoutResult> {
    const { widgetScriptUrl } = readEnv();
    if (!widgetScriptUrl) {
      throw new Error('VITE_WIDGET_SCRIPT_URL is required');
    }

    await loadWidgetScript(widgetScriptUrl);
    const WidgetCheckout = window.WidgetCheckout;
    if (!WidgetCheckout) {
      throw new Error('WidgetCheckout is unavailable');
    }

    const checkout = new WidgetCheckout({
      currency: input.currency,
      amountInCents: input.amountInCents,
      reference: input.reference,
      publicKey: input.publicKey,
      signature: { integrity: input.integritySignature },
      expirationTime: input.expiresAt,
      taxInCents: { vat: input.taxInCents },
    });

    return new Promise((resolve) => {
      checkout.open((result) => {
        const transactionId = result.transaction?.id?.trim() || null;
        resolve({ transactionId });
      });
    });
  },
};

let activeWidget: PaymentWidget = browserPaymentWidget;

export function getPaymentWidget(): PaymentWidget {
  return activeWidget;
}

/** Replaces the widget adapter. Tests use this to avoid the real script. */
export function setPaymentWidget(widget: PaymentWidget): void {
  activeWidget = widget;
}
