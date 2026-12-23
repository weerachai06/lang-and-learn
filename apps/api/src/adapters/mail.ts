/** The address must belong to a domain onboarded for Cloudflare Email Sending. It is also in wrangler.jsonc. */
const FROM = { email: "noreply@petch-dev.dev", name: "LearnLang" };

export type Mail = { to: string; subject: string; text: string };
export type SendMail = (mail: Mail) => Promise<void>;

/** `MAIL_LOG` is set by the dev scripts only: the links in these mails open an account, so production must not log them. */
export function mailer({ EMAIL, MAIL_LOG }: { EMAIL?: SendEmail; MAIL_LOG?: string }): SendMail {
  return async (mail) => {
    if (MAIL_LOG) return console.log(`[mail] ${mail.to}: ${mail.subject}\n${mail.text}`);
    if (!EMAIL) throw new Error("No EMAIL binding");
    await EMAIL.send({ from: FROM, ...mail });
  };
}
