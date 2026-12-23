import { expect, spyOn, test } from "bun:test";
import { mailer } from "./mail.ts";

const mail = { to: "a@example.com", subject: "s", text: "https://app.example/link" };
const binding = () => {
  const sent: unknown[] = [];
  return { sent, EMAIL: { send: async (message: unknown) => void sent.push(message) } as unknown as SendEmail };
};

test("sends through the binding and logs nothing", async () => {
  const log = spyOn(console, "log").mockImplementation(() => {});
  const { sent, EMAIL } = binding();
  await mailer({ EMAIL })(mail);
  expect(sent).toEqual([{ from: { email: "noreply@petch-dev.dev", name: "LearnLang" }, ...mail }]);
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
});

test("with MAIL_LOG it prints the link and sends nothing", async () => {
  const log = spyOn(console, "log").mockImplementation(() => {});
  const { sent, EMAIL } = binding();
  await mailer({ EMAIL, MAIL_LOG: "1" })(mail);
  expect(sent).toEqual([]);
  expect(log.mock.calls[0]?.[0]).toContain(mail.text);
  log.mockRestore();
});
