// Emails each enquiry to the office. Without SMTP settings, enquiries are still saved and shown in the dashboard.
import { offices, company } from '../src/content.js';

export function mailer(env) {
  if (!env.SMTP_HOST) return null;
  let tx;
  return async (e, ref) => {
    if (!tx) {
      const { default: nm } = await import('nodemailer');
      const port = Number(env.SMTP_PORT || 587);
      tx = nm.createTransport({ host: env.SMTP_HOST, port, secure: port === 465, auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined });
    }
    const office = offices.find(o => o.city === e.details.office);
    const lines = [['Reference', ref], ['Name', e.name], ['Company', e.company], ['Email', e.email], ['Phone', e.phone], ...Object.entries(e.details).map(([k, v]) => [k.replace(/_/g, ' '), v]), ['Message', e.message]];
    await tx.sendMail({
      from: env.MAIL_FROM || env.SMTP_USER, to: env.MAIL_TO || office?.email || company.email, replyTo: { name: e.name, address: e.email },
      subject: `${e.type === 'quote' ? 'Quote request' : 'Enquiry'} ${ref} from the website`,
      text: lines.filter(l => l[1]).map(l => l.join(': ')).join('\n'),
    });
  };
}
