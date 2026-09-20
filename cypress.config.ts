import { defineConfig } from "cypress";

type CapturedMessage = { HTML?: string; ID?: string; Text?: string; id?: string };

function messagesFrom(value: unknown): CapturedMessage[] {
  if (Array.isArray(value)) return value as CapturedMessage[];
  if (value && typeof value === "object" && "messages" in value) {
    const messages = value.messages;
    if (Array.isArray(messages)) return messages as CapturedMessage[];
  }
  return [];
}

function linkFrom(source: string): string | null {
  const match = source.match(/https?:\/\/[^\s"<>]+/);
  return match ? match[0].replaceAll("&amp;", "&") : null;
}

async function magicLinkFor(email: string): Promise<string> {
  const smtpUrl = process.env.CYPRESS_SMTP_URL ?? "http://127.0.0.1:54324";
  const deadline = Date.now() + 15_000;

  while (Date.now() < deadline) {
    const search = await fetch(
      `${smtpUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    );
    if (search.ok) {
      const message = messagesFrom(await search.json())[0];
      const messageId = message?.ID ?? message?.id;
      if (messageId) {
        const details = await fetch(`${smtpUrl}/api/v1/message/${messageId}`);
        if (details.ok) {
          const body = (await details.json()) as CapturedMessage;
          const link = linkFrom(`${body.Text ?? ""}\n${body.HTML ?? ""}`);
          if (link) return link;
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`No magic link arrived for ${email} within 15 seconds.`);
}

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:3000",
    setupNodeEvents(on) {
      on("task", { magicLinkFor });
    },
    supportFile: "cypress/support/e2e.ts",
  },
});
