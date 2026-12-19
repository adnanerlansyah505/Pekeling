import type { OtpMessage, OtpProvider, OtpSendResult } from './types';

/**
 * Development provider. Prints the OTP to the terminal so the phone flows can
 * be tested without paying for an SMS/WhatsApp gateway.
 */
export const consoleProvider: OtpProvider = {
  name: 'console',

  async send(message: OtpMessage): Promise<OtpSendResult> {
    const line = '─'.repeat(72);
    console.log(`\n${line}`);
    console.log('  OTP (console provider)');
    console.log(`  To      : ${message.to}`);
    console.log(`  Purpose : ${message.purpose}`);
    console.log(`  Code    : ${message.code}`);
    console.log(`${line}\n`);

    return {
      delivered: true,
      provider: 'console',
      status: 'sent',
      providerRef: null,
      failure: null,
    };
  },
};
