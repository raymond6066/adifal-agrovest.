import nodemailer from "nodemailer";

export interface NotificationMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  mandatory?: boolean;
}

export interface NotificationDeliveryResult {
  provider: string;
  providerReference: string;
  status: "SENT" | "QUEUED" | "FAILED";
}

export interface EmailProvider {
  send(message: NotificationMessage): Promise<NotificationDeliveryResult>;
}

export class SmtpEmailProvider implements EmailProvider {
  private readonly transport;

  constructor(configuration: { host: string; port: number; from: string }) {
    this.transport = nodemailer.createTransport({
      host: configuration.host,
      port: configuration.port,
      secure: false,
    });
    this.from = configuration.from;
  }

  private readonly from: string;

  async send(message: NotificationMessage): Promise<NotificationDeliveryResult> {
    const result = await this.transport.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return {
      provider: "SMTP",
      providerReference: result.messageId,
      status: "SENT",
    };
  }
}

export class MockEmailProvider implements EmailProvider {
  readonly messages: NotificationMessage[] = [];

  async send(message: NotificationMessage): Promise<NotificationDeliveryResult> {
    this.messages.push(structuredClone(message));
    return {
      provider: "MOCK_EMAIL",
      providerReference: `MOCK-EMAIL-${this.messages.length}`,
      status: "SENT",
    };
  }
}

export interface SmsProvider {
  send(input: { telephone: string; message: string }): Promise<NotificationDeliveryResult>;
}

export class MockSmsProvider implements SmsProvider {
  readonly messages: Array<{ telephone: string; message: string }> = [];

  async send(input: { telephone: string; message: string }): Promise<NotificationDeliveryResult> {
    this.messages.push(structuredClone(input));
    return {
      provider: "MOCK_SMS",
      providerReference: `MOCK-SMS-${this.messages.length}`,
      status: "SENT",
    };
  }
}
