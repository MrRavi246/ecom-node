import "server-only";

import { sendAppEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { renderQueuedEmail } from "@/services/email/templates";

const ORDER_EMAIL_LEASE_MS = 3 * 60_000;
const MAX_BATCH_SIZE = 20;
const WORKER_LEASE_MARKER = "__node_mail_worker_lease_v1__";

function retryAt(now: Date, attempts: number): Date {
  const delayMs = Math.min(60 * 60_000, 30_000 * 2 ** Math.max(0, attempts - 1));
  return new Date(now.getTime() + delayMs);
}

function errorCode(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = String(error.code);
    if (/^[A-Z0-9_-]{1,40}$/i.test(code)) return `Delivery failed (${code})`;
  }
  return "Delivery failed";
}

async function recoverExpiredLeases(now: Date): Promise<number> {
  const expired = await prisma.mail_queue.findMany({
    where: {
      template_name: "order-confirmation",
      template_data: { contains: '"queueVersion":1' },
      status: "processing",
      error_message: WORKER_LEASE_MARKER,
      scheduled_at: { lte: now },
    },
    orderBy: [{ scheduled_at: "asc" }, { id: "asc" }],
    take: MAX_BATCH_SIZE,
    select: {
      id: true,
      recipient_email: true,
      recipient_name: true,
      subject: true,
      template_name: true,
      attempts: true,
      max_attempts: true,
      scheduled_at: true,
    },
  });

  let recovered = 0;
  for (const job of expired) {
    const attempts = job.attempts ?? 0;
    const maxAttempts = Math.max(1, job.max_attempts ?? 3);
    const exhausted = attempts >= maxAttempts;
    const update = await prisma.mail_queue.updateMany({
      where: {
        id: job.id,
        status: "processing",
        error_message: WORKER_LEASE_MARKER,
        scheduled_at: job.scheduled_at,
      },
      data: {
        status: exhausted ? "failed" : "pending",
        scheduled_at: exhausted ? now : retryAt(now, attempts),
        error_message: exhausted ? "Delivery attempts exhausted after worker lease expired" : "Worker lease expired; retry scheduled",
      },
    });
    if (update.count === 0) continue;
    recovered += 1;
    if (exhausted) {
      await prisma.mail_logs.create({
        data: {
          recipient_email: job.recipient_email,
          recipient_name: job.recipient_name,
          subject: job.subject,
          template_name: job.template_name,
          status: "failed",
          error_message: "Delivery attempts exhausted after worker lease expired",
          sent_at: null,
        },
      });
    }
  }
  return recovered;
}

export async function processMailQueueBatch(
  batchSize = 10,
  now = new Date(),
): Promise<{ claimed: number; sent: number; retried: number; failed: number }> {
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > MAX_BATCH_SIZE) {
    throw new Error(`Mail queue batch size must be between 1 and ${MAX_BATCH_SIZE}`);
  }

  await recoverExpiredLeases(now);
  const candidates = await prisma.mail_queue.findMany({
    where: {
      template_name: "order-confirmation",
      template_data: { contains: '"queueVersion":1' },
      status: "pending",
      scheduled_at: { lte: now },
    },
    orderBy: [{ scheduled_at: "asc" }, { id: "asc" }],
    take: batchSize,
    select: {
      id: true,
      recipient_email: true,
      recipient_name: true,
      subject: true,
      template_name: true,
      template_data: true,
      attempts: true,
      max_attempts: true,
      scheduled_at: true,
    },
  });

  const result = { claimed: 0, sent: 0, retried: 0, failed: 0 };
  for (const candidate of candidates) {
    let rendered: ReturnType<typeof renderQueuedEmail>;
    try {
      rendered = renderQueuedEmail(candidate.template_name, candidate.template_data);
      if (/[\r\n]/.test(candidate.subject)) continue;
    } catch {
      throw new Error("Node mail queue row does not match the supported template contract");
    }

    const attempts = (candidate.attempts ?? 0) + 1;
    const maxAttempts = Math.max(1, candidate.max_attempts ?? 3);
    const leaseUntil = new Date(now.getTime() + ORDER_EMAIL_LEASE_MS);
    const claim = await prisma.mail_queue.updateMany({
      where: {
        id: candidate.id,
        status: "pending",
        attempts: candidate.attempts,
        scheduled_at: candidate.scheduled_at,
      },
      data: {
        status: "processing",
        attempts,
        scheduled_at: leaseUntil,
        error_message: WORKER_LEASE_MARKER,
      },
    });
    if (claim.count === 0) continue;
    result.claimed += 1;

    try {
      await sendAppEmail({
        to: candidate.recipient_email,
        subject: candidate.subject,
        ...(candidate.recipient_name ? { recipientName: candidate.recipient_name } : {}),
        ...rendered,
      });

      const completed = await prisma.$transaction(async (transaction) => {
        const changed = await transaction.mail_queue.updateMany({
          where: {
            id: candidate.id,
            status: "processing",
            attempts,
            scheduled_at: leaseUntil,
          },
          data: { status: "sent", sent_at: new Date(), error_message: null },
        });
        if (changed.count === 1) {
          await transaction.mail_logs.create({
            data: {
              recipient_email: candidate.recipient_email,
              recipient_name: candidate.recipient_name,
              subject: candidate.subject,
              template_name: candidate.template_name,
              status: "sent",
              sent_at: new Date(),
            },
          });
        }
        return changed.count === 1;
      });
      if (completed) result.sent += 1;
    } catch (error) {
      const message = errorCode(error);
      const failed = attempts >= maxAttempts;
      const retryTime = retryAt(now, attempts);
      const nextStatus = failed ? "failed" : "pending";
      const update = await prisma.$transaction(async (transaction) => {
        const changed = await transaction.mail_queue.updateMany({
          where: {
            id: candidate.id,
            status: "processing",
            attempts,
            scheduled_at: leaseUntil,
          },
          data: {
            status: nextStatus,
            scheduled_at: failed ? now : retryTime,
            error_message: message,
          },
        });
        if (changed.count === 1) {
          await transaction.mail_logs.create({
            data: {
              recipient_email: candidate.recipient_email,
              recipient_name: candidate.recipient_name,
              subject: candidate.subject,
              template_name: candidate.template_name,
              status: "failed",
              error_message: message,
              sent_at: null,
            },
          });
        }
        return changed.count === 1;
      });
      if (update) {
        if (failed) result.failed += 1;
        else result.retried += 1;
      }
    }
  }
  return result;
}
