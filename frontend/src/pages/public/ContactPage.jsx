import { useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

/* -------------------------------------------------------------------------
   Business contact configuration — verified values from the site's footer.
   Edit these in one place only.
   ------------------------------------------------------------------------- */
const BUSINESS = {
  name: "Frosty Pearl's",
  phoneDisplay: '072598 31351',
  phoneTel: '+917259831351',
  email: 'fp.treats@gmail.com',
  address:
    'Frosty Pearl’s, 7th Cross Rd, Bohra Layout, Gottigere, Bengaluru, Karnataka 560083',
  whatsapp: '918971515209',
};

const MAP_QUERY = encodeURIComponent(BUSINESS.address);
const MAP_EMBED_URL = `https://maps.google.com/maps?q=${MAP_QUERY}&z=15&output=embed`;
const MAP_DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`;

/* Palette */
const CREAM = '#FFFBEB';
const BERRY = '#D9468F';
const MINT = '#E0F7FA';
const AQUA = '#0891B2';
const COCOA = '#2A1E1C';
const COCOA_SOFT = '#6B5A55';
const GOLD = '#FFC83D';
const HAIRLINE = '#EFE3D6';

const SUBJECTS = [
  'General Enquiry',
  'Menu & Flavours',
  'Shop Information',
  'Feedback',
  'Other',
];

const NAME_MAX = 100;
const MESSAGE_MAX = 1000;

/** Same message for WhatsApp and the email fallback. */
function buildMessage(values) {
  return [
    "Hello Frosty Pearl's!",
    '',
    "I'd like to make an enquiry.",
    '',
    `Name: ${values.name}`,
    `Contact Number: ${values.phone}`,
    `Subject: ${values.subject}`,
    '',
    'Message:',
    values.message,
    '',
    'Thank you!',
  ].join('\n');
}

/* ---------------------------------------------------------------- icons */

function Icon({ name, className = 'h-5 w-5' }) {
  const common = {
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    className,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.7',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  if (name === 'phone') {
    return (
      <svg {...common}>
        <path d="M7.2 3.8h2.5l1.2 4.1-1.8 1.6a15 15 0 0 0 5.4 5.4l1.6-1.8 4.1 1.2v2.5a2 2 0 0 1-2.2 2A16.3 16.3 0 0 1 5.2 6a2 2 0 0 1 2-2.2Z" />
      </svg>
    );
  }
  if (name === 'mail') {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    );
  }
  if (name === 'pin') {
    return (
      <svg {...common}>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  }
  if (name === 'chat') {
    return (
      <svg {...common}>
        <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.4 9.4 0 0 1-3.3-.6L4 21l1.2-3.6A8.4 8.4 0 0 1 12.5 3a8.4 8.4 0 0 1 8.5 8.5Z" />
      </svg>
    );
  }
  return null;
}

/* -------------------------------------------------------------- component */

export default function ContactPage() {
  const [values, setValues] = useState({
    name: '',
    phone: '',
    subject: SUBJECTS[0],
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState('info');

  const headingId = useId();
  const formRef = useRef(null);

  const whatsappUrl = useMemo(() => {
    if (!BUSINESS.whatsapp) return '';
    return `https://wa.me/${BUSINESS.whatsapp}`;
  }, []);

  const setField = (field) => (event) => {
    const { value } = event.target;
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (notice) setNotice('');
  };

  const validate = () => {
    const next = {};
    const name = values.name.trim();
    const phone = values.phone.trim();
    const message = values.message.trim();
    const digits = phone.replace(/[^\d]/g, '');

    if (!name) next.name = 'Please enter your name.';
    else if (name.length > NAME_MAX) next.name = `Please keep your name under ${NAME_MAX} characters.`;

    if (!phone) next.phone = 'Please enter your contact number.';
    else if (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      next.phone = 'Please enter a valid phone number, including the country code if needed.';
    }

    if (!values.subject) next.subject = 'Please choose a subject.';
    if (!message) next.message = 'Please write a short message.';

    return next;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setNotice('');
    if (Object.keys(nextErrors).length > 0) {
      const first = Object.keys(nextErrors)[0];
      const node = formRef.current?.querySelector(`#contact-${first}`);
      node?.focus();
      return;
    }

    const payload = {
      name: values.name.trim(),
      phone: values.phone.trim(),
      subject: values.subject,
      message: values.message.trim(),
    };
    const message = buildMessage(payload);

    setIsSubmitting(true);

    try {
      if (whatsappUrl) {
        const url = `${whatsappUrl}?text=${encodeURIComponent(message)}`;
        const opened = window.open(url, '_blank', 'noopener,noreferrer');
        if (!opened) {
          setNoticeTone('error');
          setNotice(
            'Your browser blocked the WhatsApp window. Please allow pop-ups, or use the email or phone option beside this form.'
          );
        } else {
          setNoticeTone('info');
          setNotice(
            'WhatsApp opened in a new tab — press Send there to deliver your enquiry. Your message is not sent automatically.'
          );
        }
      } else {
        // No verified WhatsApp number yet: hand the same message to email.
        const subject = `Enquiry – ${payload.subject}`;
        window.location.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(
          subject
        )}&body=${encodeURIComponent(message)}`;
        setNoticeTone('info');
        setNotice(
          'Your email app should open with the enquiry ready to send. Nothing is sent until you press Send.'
        );
      }
    } catch (error) {
      console.error('Unable to open the enquiry destination', error);
      setNoticeTone('error');
      setNotice(
        'We could not open WhatsApp. Your details are still here — please call or email us using the options above.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => document.getElementById('contact-name')?.focus({ preventScroll: true }), 400);
  };

  const fieldClasses = (field) =>
    [
      'mt-1.5 block w-full rounded-lg border bg-white px-3.5 text-[15px] text-[#2A1E1C] transition-colors',
      'placeholder:text-[#9AA5AD] focus:outline-none focus:ring-2 focus:ring-[#D9468F]',
      errors[field] ? 'border-[#B42318]' : 'border-[#E6D8C6]',
    ].join(' ');

  return (
    <div className="w-full bg-white">
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        {/* 1 — Introduction */}
        <header className="mx-auto max-w-2xl pt-10 text-center sm:pt-14">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: MINT, color: AQUA }}
          >
            <Icon name="chat" className="h-6 w-6" />
          </span>

          <p
            className="mt-4 text-[11px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: BERRY }}
          >
            We&rsquo;d Love to Hear From You
          </p>

          <h1
            id={headingId}
            className="mx-auto mt-3 max-w-lg font-serif text-[2rem] font-bold leading-[1.1] tracking-[-0.015em] [text-wrap:balance] sm:text-[2.6rem]"
            style={{ color: COCOA }}
          >
            Let&rsquo;s Get in Touch
            <span style={{ color: BERRY }}>.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-[14.5px] leading-[1.7] sm:text-[15px]" style={{ color: COCOA_SOFT }}>
            Have a question, looking for directions or simply want to say hello? We&rsquo;re just a
            message away. Get in touch with Frosty Pearl&rsquo;s and we&rsquo;d be happy to hear
            from you.
          </p>

          <button
            type="button"
            onClick={scrollToForm}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{ backgroundColor: BERRY }}
          >
            Send an Enquiry
          </button>
        </header>

        {/* 2 + 3 — Details and form */}
        <div className="mt-10 grid gap-8 sm:mt-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-10">
          {/* Contact details */}
          <div>
            <h2 className="font-serif text-xl font-bold" style={{ color: COCOA }}>
              Contact Details
            </h2>

            <ul className="mt-4 space-y-3">
              <li>
                <a
                  href={`tel:${BUSINESS.phoneTel}`}
                  className="group flex items-start gap-3.5 rounded-2xl border p-4 transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
                  style={{ borderColor: HAIRLINE }}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: MINT, color: AQUA }}
                  >
                    <Icon name="phone" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: COCOA_SOFT }}>
                      Phone
                    </span>
                    <span className="mt-0.5 block text-[15px] font-semibold" style={{ color: COCOA }}>
                      {BUSINESS.phoneDisplay}
                    </span>
                    <span className="mt-0.5 block text-[13px] font-medium" style={{ color: BERRY }}>
                      Call Us
                    </span>
                  </span>
                </a>
              </li>

              <li>
                <a
                  href={`mailto:${BUSINESS.email}`}
                  className="group flex items-start gap-3.5 rounded-2xl border p-4 transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
                  style={{ borderColor: HAIRLINE }}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: MINT, color: AQUA }}
                  >
                    <Icon name="mail" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: COCOA_SOFT }}>
                      Email
                    </span>
                    <span className="mt-0.5 block break-all text-[15px] font-semibold" style={{ color: COCOA }}>
                      {BUSINESS.email}
                    </span>
                    <span className="mt-0.5 block text-[13px] font-medium" style={{ color: BERRY }}>
                      Send Email
                    </span>
                  </span>
                </a>
              </li>

              <li>
                <div
                  className="flex items-start gap-3.5 rounded-2xl border p-4"
                  style={{ borderColor: HAIRLINE }}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: MINT, color: AQUA }}
                  >
                    <Icon name="pin" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: COCOA_SOFT }}>
                      Address
                    </p>
                    <p className="mt-0.5 text-[14.5px] leading-relaxed" style={{ color: COCOA }}>
                      {BUSINESS.address}
                    </p>
                    <a
                      href={MAP_DIRECTIONS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex text-[13px] font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
                      style={{ color: BERRY }}
                    >
                      Get Directions
                    </a>
                  </div>
                </div>
              </li>

              {whatsappUrl && (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-3.5 rounded-2xl border p-4 transition-colors hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
                    style={{ borderColor: HAIRLINE }}
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: MINT, color: AQUA }}
                    >
                      <Icon name="chat" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: COCOA_SOFT }}>
                        WhatsApp
                      </span>
                      <span className="mt-0.5 block text-[15px] font-semibold" style={{ color: COCOA }}>
                        Chat with us
                      </span>
                      <span className="mt-0.5 block text-[13px] font-medium" style={{ color: BERRY }}>
                        Chat on WhatsApp
                      </span>
                    </span>
                  </a>
                </li>
              )}
            </ul>

            {!whatsappUrl && (
              <p className="mt-3 text-[12.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                WhatsApp is not configured yet — enquiries sent from the form below open in your
                email app instead. Call or email us any time.
              </p>
            )}
          </div>

          {/* Enquiry form */}
          <section
            ref={formRef}
            aria-labelledby="contact-form-heading"
            className="scroll-mt-24 rounded-2xl border bg-white p-5 shadow-[0_18px_44px_-38px_rgba(42,30,28,0.7)] sm:p-7"
            style={{ borderColor: HAIRLINE }}
          >
            <h2 id="contact-form-heading" className="font-serif text-xl font-bold" style={{ color: COCOA }}>
              Have Something on Your Mind?
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
              Whether you have a question about our desserts, want to know more about the shop or
              simply need some information, drop us a message.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-5">
              <div>
                <label htmlFor="contact-name" className="text-[13px] font-semibold" style={{ color: COCOA }}>
                  Your name <span style={{ color: BERRY }}>*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={values.name}
                  onChange={setField('name')}
                  maxLength={NAME_MAX}
                  placeholder="Enter your name"
                  autoComplete="name"
                  aria-invalid={errors.name ? 'true' : undefined}
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                  className={`${fieldClasses('name')} min-h-[48px]`}
                />
                {errors.name && (
                  <p id="contact-name-error" className="mt-1.5 text-[12.5px] font-medium" style={{ color: '#B42318' }}>
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label htmlFor="contact-phone" className="text-[13px] font-semibold" style={{ color: COCOA }}>
                  Your contact number <span style={{ color: BERRY }}>*</span>
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  inputMode="tel"
                  value={values.phone}
                  onChange={setField('phone')}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                  aria-invalid={errors.phone ? 'true' : undefined}
                  aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                  className={`${fieldClasses('phone')} min-h-[48px]`}
                />
                {errors.phone && (
                  <p id="contact-phone-error" className="mt-1.5 text-[12.5px] font-medium" style={{ color: '#B42318' }}>
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label htmlFor="contact-subject" className="text-[13px] font-semibold" style={{ color: COCOA }}>
                  Subject <span style={{ color: BERRY }}>*</span>
                </label>
                <select
                  id="contact-subject"
                  value={values.subject}
                  onChange={setField('subject')}
                  className={`${fieldClasses('subject')} min-h-[48px] appearance-none pr-9`}
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2358636C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>\")",
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 0.75rem center',
                    backgroundSize: '1rem',
                  }}
                >
                  {SUBJECTS.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="contact-message" className="text-[13px] font-semibold" style={{ color: COCOA }}>
                    Your message <span style={{ color: BERRY }}>*</span>
                  </label>
                  <span className="text-[11.5px]" style={{ color: COCOA_SOFT }}>
                    {values.message.length}/{MESSAGE_MAX}
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  value={values.message}
                  onChange={setField('message')}
                  maxLength={MESSAGE_MAX}
                  rows={4}
                  placeholder="Write your message here..."
                  aria-invalid={errors.message ? 'true' : undefined}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  className={`${fieldClasses('message')} resize-y py-3 leading-relaxed`}
                />
                {errors.message && (
                  <p id="contact-message-error" className="mt-1.5 text-[12.5px] font-medium" style={{ color: '#B42318' }}>
                    {errors.message}
                  </p>
                )}
              </div>

              {notice && (
                <p
                  role="status"
                  className="mt-4 rounded-lg px-4 py-3 text-[13px] font-medium"
                  style={
                    noticeTone === 'error'
                      ? { backgroundColor: '#FDECEA', color: '#B42318' }
                      : { backgroundColor: MINT, color: '#0B6470' }
                  }
                >
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ backgroundColor: BERRY }}
              >
                {isSubmitting ? (
                  'Opening…'
                ) : (
                  <>
                    <Icon name="chat" className="h-5 w-5" />
                    Send on WhatsApp
                  </>
                )}
              </button>

              <p className="mt-3 text-[11.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                {whatsappUrl
                  ? 'This opens WhatsApp with your message ready — you press Send there. Nothing is sent automatically.'
                  : 'This opens your email app with your message ready — you press Send there. Nothing is sent automatically.'}
              </p>
            </form>
          </section>
        </div>

        {/* 4 — Find us */}
        <section className="mt-14 border-t pt-12 sm:mt-16" style={{ borderColor: HAIRLINE }}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-end lg:gap-12">
            <div>
              <p
                className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]"
                style={{ color: BERRY }}
              >
                <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
                Come Visit Us
              </p>
              <h2
                className="mt-4 max-w-[16ch] font-serif text-[1.75rem] font-bold leading-[1.15] sm:text-4xl lg:text-[2.4rem]"
                style={{ color: COCOA }}
              >
                Find Your Way to Something Sweet
                <span style={{ color: BERRY }}>.</span>
              </h2>
            </div>

            <p className="max-w-[58ch] text-[15px] leading-[1.75]" style={{ color: COCOA_SOFT }}>
              Planning a visit? We&rsquo;d love to welcome you. Find Frosty Pearl&rsquo;s on the map
              and drop by whenever it suits you.
            </p>
          </div>

          <div
            className="mt-7 overflow-hidden rounded-2xl border"
            style={{ borderColor: HAIRLINE }}
          >
            <iframe
              title="Map to Frosty Pearl's in Gottigere, Bengaluru"
              src={MAP_EMBED_URL}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block h-[280px] w-full sm:h-[360px] lg:h-[420px]"
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13.5px] leading-relaxed" style={{ color: COCOA_SOFT }}>
              {BUSINESS.address}
            </p>
            <a
              href={MAP_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full px-6 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{ backgroundColor: BERRY }}
            >
              Get Directions
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          </div>
        </section>
      </div>

      {/* 5 — Closing */}
      <section className="w-full" style={{ backgroundColor: CREAM }}>
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <h2 className="max-w-[24ch] font-serif text-[1.4rem] font-bold leading-tight sm:text-2xl" style={{ color: COCOA }}>
              Your Next Visit Could Be Just Around the Corner
              <span style={{ color: BERRY }}>.</span>
            </h2>
            <p className="mt-2 max-w-[52ch] text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
              Whether it&rsquo;s a quick question or a plan to visit us, we&rsquo;re always happy to
              hear from you.
            </p>
          </div>

          <Link
            to="/menu"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full border bg-white px-6 text-[14.5px] font-semibold transition-colors hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9468F]"
            style={{ borderColor: '#E6D8C6', color: COCOA }}
          >
            Explore Our Menu
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>
    </div>
  );
}