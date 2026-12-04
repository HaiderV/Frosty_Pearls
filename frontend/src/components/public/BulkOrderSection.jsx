import { useEffect, useId, useRef, useState } from 'react';
import shopPhoto from '../../assets/shop_4.jpg';

/* -------------------------------------------------------------------------
   Contact configuration
   Replace these with the shared business contact config if the project
   exposes one — they are kept together so there is a single place to edit.
   ------------------------------------------------------------------------- */
const WHATSAPP_NUMBER = '7259831351';
const WHATSAPP_COUNTRY_CODE = '91'; // India
const BUSINESS_EMAIL = 'fp.treats@gmail.com';
const BUSINESS_PHONE_TEL = '+917259831351';
const BUSINESS_PHONE_DISPLAY = '72598 31351';

/* Palette — white and green, bridging the cream reviews band and teal footer. */
const GREEN_DEEP = '#0B5C47';
const GREEN = '#0F7A5F';
const GOLD = '#FFC83D';
const SLATE = '#58636C';
const HAIRLINE = '#E4ECE8';

const OCCASIONS = [
  'Birthday',
  'Party',
  'Family Gathering',
  'Corporate Event',
  'Wedding / Celebration',
  'Other',
];

const OCCASION_LABELS = ['Birthdays', 'Parties', 'Family Gatherings', 'Special Events'];

const NAME_MAX = 100;
const NOTES_MAX = 600;

const SECTION_STYLES = `
.fp-bulk-reveal {
  opacity: 0;
  transform: translate3d(0, 16px, 0);
  transition: opacity 0.8s ease, transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fp-bulk-reveal.is-in {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (prefers-reduced-motion: reduce) {
  .fp-bulk-reveal {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
`;

/** Local 10-digit number + country code → international WhatsApp number. */
function toInternational(number, countryCode) {
  const digits = String(number).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith(countryCode) && digits.length > 10) return digits;
  if (digits.length === 10) return `${countryCode}${digits}`;
  return digits;
}

function formatEventDate(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Same message for WhatsApp and email; optional lines only when filled. */
function buildMessage(values) {
  const lines = [
    "Hello Frosty Pearl's!",
    '',
    'I would like to enquire about a bulk order.',
    '',
    `Name: ${values.name}`,
    `Contact Number: ${values.phone}`,
  ];

  if (values.occasion) lines.push(`Occasion: ${values.occasion}`);
  if (values.eventDate) lines.push(`Event Date: ${formatEventDate(values.eventDate)}`);
  if (values.quantity) lines.push(`Approximate Quantity: ${values.quantity}`);
  if (values.notes) lines.push(`Additional Requirements: ${values.notes}`);

  lines.push('', 'Please share the available options and details. Thank you!');

  return lines.join('\n');
}

function WhatsAppIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.69 8.24-8.23 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29Z" />
    </svg>
  );
}

export default function BulkOrderSection({ className = '' }) {
  const [values, setValues] = useState({
    name: '',
    phone: '',
    occasion: '',
    eventDate: '',
    quantity: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [actionNote, setActionNote] = useState('');

  const blockRef = useRef(null);
  const headingId = useId();

  const setField = (field) => (event) => {
    const { value } = event.target;
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (actionNote) setActionNote('');
  };

  const validate = () => {
    const next = {};
    const name = values.name.trim();
    const phone = values.phone.trim();
    const digits = phone.replace(/[^\d]/g, '');

    if (!name) next.name = 'Please enter your name.';
    else if (name.length > NAME_MAX) next.name = `Please keep your name under ${NAME_MAX} characters.`;

    if (!phone) next.phone = 'Please enter a contact number.';
    else if (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      next.phone = 'Please enter a valid phone number, including the country code if needed.';
    }

    return next;
  };

  /** Trims text values, keeps every field so nothing is lost between actions. */
  const snapshot = () => ({
    name: values.name.trim(),
    phone: values.phone.trim(),
    occasion: values.occasion,
    eventDate: values.eventDate,
    quantity: values.quantity.trim(),
    notes: values.notes.trim(),
  });

  const guard = () => {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setActionNote('');
      return false;
    }
    return true;
  };

  const handleWhatsApp = () => {
    if (!guard()) return;

    const number = toInternational(WHATSAPP_NUMBER, WHATSAPP_COUNTRY_CODE);
    const url = `https://wa.me/${number}?text=${encodeURIComponent(buildMessage(snapshot()))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setActionNote('WhatsApp opened in a new tab. Press Send there to send your enquiry.');
  };

  // Scroll reveal.
  useEffect(() => {
    const node = blockRef.current;
    if (!node) return undefined;

    const rect = node.getBoundingClientRect();
    const startsInView = rect.top < window.innerHeight && rect.bottom > 0;
    if (startsInView || typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-in');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const fieldClasses = (field) =>
    [
      'mt-1.5 block w-full rounded-lg border bg-white px-3.5 text-[15px] text-[#263746] transition-colors',
      'placeholder:text-[#9AA5AD] focus:outline-none focus:ring-2 focus:ring-[#0F7A5F]',
      errors[field] ? 'border-[#B42318]' : 'border-[#DCE6E1]',
    ].join(' ');

  return (
    <section
      id="bulk-order"
      className={`w-full scroll-mt-24 ${className}`.trim()}
      aria-labelledby={headingId}
    >
      <style>{SECTION_STYLES}</style>

      <div className="w-full bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div ref={blockRef} className="fp-bulk-reveal mx-auto max-w-6xl">
          {/* Introduction */}
          <div className="mx-auto max-w-2xl text-center">
            <p
              className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: GREEN }}
            >
              <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
              Bulk Orders Available
              <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
            </p>

            <h2
              id={headingId}
              className="mt-5 font-serif text-[2rem] font-bold leading-[1.12] tracking-[-0.015em] text-[#263746] [text-wrap:balance] sm:text-4xl lg:text-[2.75rem]"
            >
              Sweet Moments, Made for Sharing
              <span style={{ color: GREEN }}>.</span>
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.75] text-[#58636C] sm:text-base">
              Planning a birthday, celebration, party or special gathering? Make it sweeter with
              Frosty Pearl&rsquo;s. Get in touch with us for bulk ice cream and dessert enquiries,
              and let&rsquo;s plan something delightful for your occasion.
            </p>

            <p className="mx-auto mt-3 max-w-lg text-[14px] leading-relaxed text-[#58636C]">
              From small gatherings to special celebrations, we&rsquo;d love to hear about your
              requirements.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2 lg:gap-8">
            {/* Visual */}
            <div
              className="relative overflow-hidden rounded-2xl p-4 sm:p-5"
              style={{ backgroundColor: GREEN_DEEP }}
            >
              <div className="aspect-square w-full overflow-hidden rounded-xl">
                <img
                  src={shopPhoto}
                  alt="Frosty Pearl's shop, ready to welcome you"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>

              <ul className="relative mt-5 flex flex-wrap gap-2">
                {OCCASION_LABELS.map((label) => (
                  <li
                    key={label}
                    className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white"
                  >
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            {/* Enquiry form */}
            <div
              className="rounded-2xl border bg-white p-5 shadow-[0_16px_40px_-32px_rgba(38,55,70,0.5)] sm:p-7"
              style={{ borderColor: HAIRLINE }}
            >
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  handleWhatsApp();
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bulk-name" className="text-[13px] font-semibold text-[#263746]">
                      Your name <span style={{ color: GREEN }}>*</span>
                    </label>
                    <input
                      id="bulk-name"
                      type="text"
                      value={values.name}
                      onChange={setField('name')}
                      maxLength={NAME_MAX}
                      placeholder="Enter your name"
                      autoComplete="name"
                      aria-invalid={errors.name ? 'true' : undefined}
                      aria-describedby={errors.name ? 'bulk-name-error' : undefined}
                      className={`${fieldClasses('name')} min-h-[48px]`}
                    />
                    {errors.name && (
                      <p id="bulk-name-error" className="mt-1.5 text-[12.5px] font-medium text-[#B42318]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bulk-phone" className="text-[13px] font-semibold text-[#263746]">
                      Contact number <span style={{ color: GREEN }}>*</span>
                    </label>
                    <input
                      id="bulk-phone"
                      type="tel"
                      inputMode="tel"
                      value={values.phone}
                      onChange={setField('phone')}
                      placeholder="Enter your phone number"
                      autoComplete="tel"
                      aria-invalid={errors.phone ? 'true' : undefined}
                      aria-describedby={errors.phone ? 'bulk-phone-error' : undefined}
                      className={`${fieldClasses('phone')} min-h-[48px]`}
                    />
                    {errors.phone && (
                      <p id="bulk-phone-error" className="mt-1.5 text-[12.5px] font-medium text-[#B42318]">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bulk-occasion" className="text-[13px] font-semibold text-[#263746]">
                      Occasion <span className="font-normal text-[#58636C]">(optional)</span>
                    </label>
                    <select
                      id="bulk-occasion"
                      value={values.occasion}
                      onChange={setField('occasion')}
                      className={`${fieldClasses('occasion')} min-h-[48px] appearance-none pr-9`}
                      style={{
                        backgroundImage:
                          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2358636C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>\")",
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 0.75rem center',
                        backgroundSize: '1rem',
                      }}
                    >
                      <option value="">Select an occasion</option>
                      {OCCASIONS.map((occasion) => (
                        <option key={occasion} value={occasion}>
                          {occasion}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="bulk-date" className="text-[13px] font-semibold text-[#263746]">
                      Event date <span className="font-normal text-[#58636C]">(optional)</span>
                    </label>
                    <input
                      id="bulk-date"
                      type="date"
                      value={values.eventDate}
                      onChange={setField('eventDate')}
                      className={`${fieldClasses('eventDate')} min-h-[48px]`}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="bulk-quantity" className="text-[13px] font-semibold text-[#263746]">
                      Approximate quantity{' '}
                      <span className="font-normal text-[#58636C]">(optional)</span>
                    </label>
                    <input
                      id="bulk-quantity"
                      type="text"
                      inputMode="numeric"
                      value={values.quantity}
                      onChange={setField('quantity')}
                      placeholder="e.g. 50 people / 30 cups"
                      className={`${fieldClasses('quantity')} min-h-[48px]`}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <label htmlFor="bulk-notes" className="text-[13px] font-semibold text-[#263746]">
                        Additional requirements{' '}
                        <span className="font-normal text-[#58636C]">(optional)</span>
                      </label>
                      <span className="text-[11.5px] text-[#58636C]">
                        {values.notes.length}/{NOTES_MAX}
                      </span>
                    </div>
                    <textarea
                      id="bulk-notes"
                      value={values.notes}
                      onChange={setField('notes')}
                      maxLength={NOTES_MAX}
                      rows={3}
                      placeholder="Tell us what you're looking for..."
                      className={`${fieldClasses('notes')} resize-y py-3 leading-relaxed`}
                    />
                  </div>
                </div>

                {/* Primary action */}
                <button
                  type="submit"
                  className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-lg px-6 text-[15px] font-semibold text-white transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7A5F] focus-visible:ring-offset-2"
                  style={{ backgroundColor: GREEN }}
                >
                  <WhatsAppIcon />
                  Enquire on WhatsApp
                </button>

                <p className="mt-3 text-[12px] leading-relaxed" style={{ color: SLATE }}>
                  This form sends your enquiry through WhatsApp. Our team will confirm
                  availability, pricing and order details with you.
                </p>
              </form>

              {actionNote && (
                <p role="status" className="mt-3 text-[12.5px] font-medium" style={{ color: GREEN }}>
                  {actionNote}
                </p>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <a
                  href={`mailto:${BUSINESS_EMAIL}`}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border bg-[#EAF3EF] px-4 text-[14px] font-semibold text-[#0B5C47] shadow-sm transition-colors hover:border-[#9FBEAF] hover:bg-[#DFECE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7A5F] focus-visible:ring-offset-2"
                  style={{ borderColor: '#B7D0C5' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                  Email enquiry
                </a>

                <a
                  href={`tel:${BUSINESS_PHONE_TEL}`}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border bg-[#EAF3EF] px-4 text-[14px] font-semibold text-[#0B5C47] shadow-sm transition-colors hover:border-[#9FBEAF] hover:bg-[#DFECE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7A5F] focus-visible:ring-offset-2"
                  style={{ borderColor: '#B7D0C5' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7.2 3.8h2.5l1.2 4.1-1.8 1.6a15 15 0 0 0 5.4 5.4l1.6-1.8 4.1 1.2v2.5a2 2 0 0 1-2.2 2A16.3 16.3 0 0 1 5.2 6a2 2 0 0 1 2-2.2Z" />
                  </svg>
                  Call us · {BUSINESS_PHONE_DISPLAY}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
