import { useState } from 'react';
import { Clock, Mail, MessageSquare, Send } from 'lucide-react';
import { PortalHeader } from '@/components/layout/PortalLayout';
import { Card } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/form';
import { getUser } from '@/lib/api';
import { SUPPORT_EMAIL, SUPPORT_HOURS, TELEGRAM_URL } from '@/lib/contact';
import { usePageTitle } from '@/lib/usePageTitle';

export default function SupportPage() {
  usePageTitle('Support');
  const user = getUser();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const mailtoHref = () => {
    const lines = [message.trim(), '', '—', `Account: ${user?.email ?? ''}`].join('\n');
    const params = new URLSearchParams({
      subject: subject.trim() || 'Support request',
      body: lines,
    });
    return `mailto:${SUPPORT_EMAIL}?${params.toString()}`;
  };

  const sendEmail = () => {
    window.location.href = mailtoHref();
  };

  return (
    <>
      <PortalHeader
        title="Support"
        subtitle="We’re here to help with activation, licences, billing and your account."
      />

      {/* Primary channels */}
      <div className="grid gap-4 sm:grid-cols-2">
        <a
          href={TELEGRAM_URL}
          target="_blank"
          rel="noreferrer"
          className="group flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
        >
          <span className="grid h-11 w-11 shrink-0 place-content-center rounded-xl bg-[#229ED9]/10 text-[#229ED9]">
            <Send className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900">Chat on Telegram</h2>
            <p className="mt-1 text-sm text-gray-600">
              The fastest way to reach us during market hours — usually a reply within minutes.
            </p>
            <span className="mt-2 inline-block text-sm font-semibold text-brand-700 group-hover:text-brand-800">
              Open Telegram →
            </span>
          </div>
        </a>

        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="group flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
        >
          <span className="grid h-11 w-11 shrink-0 place-content-center rounded-xl bg-brand-50 text-brand-700">
            <Mail className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900">Email us</h2>
            <p className="mt-1 text-sm text-gray-600">
              For anything to do with licences, invoices or your account.
            </p>
            <span className="mt-2 inline-block break-all text-sm font-semibold text-brand-700 group-hover:text-brand-800">
              {SUPPORT_EMAIL}
            </span>
          </div>
        </a>
      </div>

      {/* Message composer (opens the customer's email client, pre-filled) */}
      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-brand-700" />
          <h2 className="font-semibold text-gray-900">Send us a message</h2>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          This opens your email app with the details filled in — just hit send.
        </p>

        <div className="mt-4 space-y-4">
          <Field label="Subject" htmlFor="subject">
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Trouble activating my EA"
            />
          </Field>
          <Field label="Message" htmlFor="message">
            <Textarea
              id="message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what’s happening and we’ll get right on it."
            />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={sendEmail} disabled={!message.trim()}>
              <Mail className="mr-1.5 h-4 w-4" /> Open email
            </Button>
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Send className="h-4 w-4" /> Message on Telegram
            </a>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
          <Clock className="h-4 w-4 text-gray-400" />
          {SUPPORT_HOURS}
        </div>
      </Card>
    </>
  );
}
