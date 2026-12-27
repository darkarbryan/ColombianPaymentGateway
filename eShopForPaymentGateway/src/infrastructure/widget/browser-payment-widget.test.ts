import { browserPaymentWidget } from './browser-payment-widget';

const widgetInput = {
  publicKey: 'pub_test',
  currency: 'COP',
  amountInCents: 12878500,
  reference: 'pay-ref-1',
  integritySignature: 'sig',
  expiresAt: '2026-12-27T18:00:00.000Z',
  taxInCents: 1900000,
};

describe('browserPaymentWidget', () => {
  const originalWidget = window.WidgetCheckout;
  const originalScriptUrl = process.env.VITE_WIDGET_SCRIPT_URL;

  afterEach(() => {
    window.WidgetCheckout = originalWidget;
    process.env.VITE_WIDGET_SCRIPT_URL = originalScriptUrl;
  });

  it('returns the transaction id from the hosted widget callback', async () => {
    process.env.VITE_WIDGET_SCRIPT_URL = 'https://example.test/widget.js';
    window.WidgetCheckout = class {
      open(callback: (result: { transaction?: { id?: string } }) => void) {
        callback({ transaction: { id: 'txn-9' } });
      }
    };

    await expect(browserPaymentWidget.open(widgetInput)).resolves.toEqual({
      transactionId: 'txn-9',
    });
  });

  it('returns a null transaction id when the shopper closes the widget', async () => {
    process.env.VITE_WIDGET_SCRIPT_URL = 'https://example.test/widget.js';
    window.WidgetCheckout = class {
      open(callback: (result: { transaction?: { id?: string } }) => void) {
        callback({});
      }
    };

    await expect(browserPaymentWidget.open(widgetInput)).resolves.toEqual({
      transactionId: null,
    });
  });

  it('rejects when the widget script url is missing', async () => {
    process.env.VITE_WIDGET_SCRIPT_URL = '';
    await expect(browserPaymentWidget.open(widgetInput)).rejects.toThrow(
      'VITE_WIDGET_SCRIPT_URL is required',
    );
  });
});
