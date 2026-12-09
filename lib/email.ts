import nodemailer from "nodemailer";
import { loadEnv } from "./env";

export interface AuthEmail {
  to: string;
  recipientName?: string;
  subject: string;
  text: string;
  html?: string;
}

let productionTransport: ReturnType<typeof nodemailer.createTransport> | undefined;

function getProductionTransport(
  env: ReturnType<typeof loadEnv>,
): ReturnType<typeof nodemailer.createTransport> {
  if (productionTransport) return productionTransport;
  if (
    !env.SMTP_HOST ||
    !env.SMTP_PORT ||
    !env.SMTP_USER ||
    !env.SMTP_PASSWORD ||
    !env.SMTP_ENCRYPTION ||
    !env.SMTP_FROM_ADDRESS ||
    !env.SMTP_FROM_NAME
  ) {
    throw new Error("SMTP configuration is required in production");
  }

  const encryption = env.SMTP_ENCRYPTION.toLowerCase();
  productionTransport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: encryption === "ssl",
    requireTLS: encryption === "tls" || encryption === "starttls",
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 45_000,
  });
  return productionTransport;
}

export async function sendAppEmail(message: AuthEmail): Promise<void> {
  const env = loadEnv();
  if (env.NODE_ENV !== "production") {
    console.info("[development email]", message);
    return;
  }

  const transporter = getProductionTransport(env);
  const from = {
    name: env.SMTP_FROM_NAME,
    address: env.SMTP_FROM_ADDRESS,
  };
  await transporter.sendMail({
    from,
    to: message.recipientName
      ? { name: message.recipientName, address: message.to }
      : message.to,
    subject: message.subject,
    text: message.text,
    ...(message.html ? { html: message.html } : {}),
  });
}

export async function sendAuthEmail(message: AuthEmail): Promise<void> {
  await sendAppEmail(message);
}
