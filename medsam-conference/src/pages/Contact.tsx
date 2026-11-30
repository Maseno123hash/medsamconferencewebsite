
import { useState, type FormEvent } from 'react'
import {
  Mail, Phone, MapPin, Send, CheckCircle2,
  Building2, Clock, Users, ClipboardList,
} from 'lucide-react'
import { Seo } from '../components/ui/Seo'
import { Field, Input, Textarea } from '../components/ui/FormControls'
import { Button } from '../components/ui/Button'
import { useToast } from '../components/ui/Toast'
import { requireSupabase, isSupabaseConfigured } from '../lib/supabase'
import { useConfig } from '../hooks/useAdminAuth'
import { isValidEmail, isValidPhone } from '../lib/utils'
import { SocialLinks } from '../components/layout/SocialLinks'

type Mode = 'contact' | 'application'

interface ContactForm {
  name: string
  email: string
  phone: string
  subject: string
  message: string
}

interface ApplicationForm {
  name: string
  email: string
  phone: string
  institution: string
  course: string
  committee: string
  role: string
  skills: string
  motivation: string
  experience: string
}

const INITIAL_CONTACT: ContactForm = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
}

const INITIAL_APPLICATION: ApplicationForm = {
  name: '',
  email: '',
  phone: '',
  institution: '',
  course: '',
  committee: '',
  role: '',
  skills: '',
  motivation: '',
  experience: '',
}

const COMMITTEES: Record<string, string[]> = {
  'Scientific and Academic Committee': [
    'Research Reviewer',
    'Programme Assistant',
    'Session Coordinator',
  ],
  'Partnerships and Resource Mobilisation Committee': [
    'Sponsorship Officer',
    'Donor Relations Officer',
    'Exhibition Coordinator',
  ],
  'Regional Outreach Committee': [
    'University Liaison',
    'Institutional Engagement Officer',
    'Delegation Coordinator',
  ],
  'Logistics and Protocol Committee': [
    'Venue Officer',
    'Transport Officer',
    'Accommodation Officer',
    'Protocol Officer',
  ],
  'Hospitality and Registration Committee': [
    'Delegate Services Officer',
    'Registration Officer',
    'Accommodation Support Officer',
  ],
  'Publicity and Communications Committee': [
    'Publicity Officer',
    'Media Officer',
    'Photography and Videography Team',
    'Digital Communications Officer',
  ],
  'Finance and Procurement Committee': [
    'Budget Support Officer',
    'Procurement Officer',
    'Financial Administration Officer',
  ],
  'Secretariat and Administration Committee': [
    'Documentation Officer',
    'Scheduling Officer',
    'General Coordination Officer',
  ],
}

export default function Contact() {
  const { notify } = useToast()
  const { config } = useConfig()

  const [mode, setMode] = useState<Mode>('contact')
  const [contact, setContact] = useState<ContactForm>(INITIAL_CONTACT)
  const [application, setApplication] =
    useState<ApplicationForm>(INITIAL_APPLICATION)

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [fatal, setFatal] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const setContactField =
    (key: keyof ContactForm) =>
    (e: { target: { value: string } }) => {
      setContact((previous) => ({
        ...previous,
        [key]: e.target.value,
      }))
      setErrors((previous) => ({ ...previous, [key]: '' }))
    }

  const setApplicationField =
    (key: keyof ApplicationForm) =>
    (e: { target: { value: string } }) => {
      const value = e.target.value

      setApplication((previous) => ({
        ...previous,
        [key]: value,
        ...(key === 'committee' ? { role: '' } : {}),
      }))

      setErrors((previous) => ({
        ...previous,
        [key]: '',
        ...(key === 'committee' ? { role: '' } : {}),
      }))
    }

  function validateContact() {
    const next: Record<string, string> = {}

    if (contact.name.trim().length < 2)
      next.name = 'Please enter your name.'

    if (!isValidEmail(contact.email))
      next.email = 'Please enter a valid email address.'

    if (contact.phone && !isValidPhone(contact.phone))
      next.phone = 'Please enter a valid phone number.'

    if (contact.subject.trim().length < 3)
      next.subject = 'Please add a short subject.'

    if (contact.message.trim().length < 10)
      next.message = 'Please write a message (minimum 10 characters).'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  function validateApplication() {
    const next: Record<string, string> = {}

    if (application.name.trim().length < 2)
      next.name = 'Please enter your full name.'

    if (!isValidEmail(application.email))
      next.email = 'Please enter a valid email address.'

    if (!application.phone.trim() || !isValidPhone(application.phone))
      next.phone = 'Please enter a valid telephone number.'

    if (application.institution.trim().length < 2)
      next.institution = 'Please enter your institution.'

    if (!application.committee)
      next.committee = 'Please select a committee.'

    if (!application.role)
      next.role = 'Please select your preferred role.'

    if (application.skills.trim().length < 10)
      next.skills = 'Please provide some details about your skills.'

    if (application.motivation.trim().length < 20)
      next.motivation = 'Please provide a motivation statement.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()

    if (!isSupabaseConfigured) {
      setFatal(
        'The application database is not connected. Please contact the organising team directly.',
      )
      return
    }

    const valid =
      mode === 'contact'
        ? validateContact()
        : validateApplication()

    if (!valid) {
      notify('error', 'Please complete the highlighted fields.')
      return
    }

    setSubmitting(true)
    setFatal(null)

    try {
      let record

      if (mode === 'contact') {
        record = {
          name: contact.name.trim(),
          email: contact.email.trim().toLowerCase(),
          phone: contact.phone.trim() || null,
          subject: contact.subject.trim(),
          message: contact.message.trim(),
          is_read: false,
        }
      } else {
        const message = [
          'EAST AFRICAN MATERNAL AND NEWBORN HEALTH SUMMIT (EAMNHS) 2027',
          'ORGANISING COMMITTEE APPLICATION',
          '',
          `Full name: ${application.name.trim()}`,
          `Email: ${application.email.trim()}`,
          `Telephone: ${application.phone.trim()}`,
          `Institution: ${application.institution.trim()}`,
          `Course/profession and year: ${application.course.trim() || 'Not provided'}`,
          '',
          `Preferred committee: ${application.committee}`,
          `Preferred role: ${application.role}`,
          '',
          'RELEVANT SKILLS AND EXPERIENCE',
          application.skills.trim(),
          '',
          'MOTIVATION STATEMENT',
          application.motivation.trim(),
          '',
          'PREVIOUS LEADERSHIP/VOLUNTEERING EXPERIENCE',
          application.experience.trim() || 'Not provided',
        ].join('\n')

        record = {
          name: application.name.trim(),
          email: application.email.trim().toLowerCase(),
          phone: application.phone.trim(),
          subject: 'EAMNHS 2027 – Organising Committee Application',
          message,
          is_read: false,
        }
      }

      const { error } = await requireSupabase()
        .from('contact_messages')
        .insert(record)

      if (error) throw new Error(error.message)

      setDone(true)

      notify(
        'success',
        mode === 'application'
          ? 'Your organising committee application has been submitted.'
          : 'Your message has been sent.',
      )
    } catch (err) {
      setFatal(
        err instanceof Error
          ? err.message
          : 'Submission failed. Please try again or contact us directly.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setDone(false)
    setErrors({})
    setFatal(null)
    setContact(INITIAL_CONTACT)
    setApplication(INITIAL_APPLICATION)
  }

  return (
    <>
      <Seo
        title="Contact and Organising Committee Applications"
        description="Contact the MEDSAM Scientific Team or apply to join the East African Maternal and Newborn Health Summit 2027 Organising Committee."
      />

      <section className="bg-navy-950 py-14 md:py-16">
        <div className="container-x">
          <span className="eyebrow-light">Get In Touch</span>
          <h1 className="h-display text-white">
            Contact the Organising Team
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-navy-100">
            Questions about the summit, applications, partnerships or
            participation? We would love to hear from you.
          </p>
        </div>
      </section>

      <section className="section bg-slate-50">
        <div className="container-x grid gap-10 lg:grid-cols-[380px_1fr]">

          {/* ORGANISING TEAM DETAILS */}
          <div className="space-y-5">
            <div className="card p-6">
              <h2 className="flex items-center gap-2.5 text-base font-bold text-navy-950">
                <Building2 size={19} className="text-gold-600" />
                Organising Team
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {config.teamName}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {config.institutionName}
              </p>
            </div>

            <a
              href={`mailto:${config.contactEmail}`}
              className="card card-hover flex items-center gap-4 p-5"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                <Mail size={21} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black tracking-[0.18em] text-slate-400 uppercase">
                  Email
                </p>
                <p className="truncate text-sm font-bold text-navy-950">
                  {config.contactEmail}
                </p>
              </div>
            </a>

            {config.contactPhones.map((p) => (
              <a
                key={p}
                href={`tel:${p.replace(/\s/g, '')}`}
                className="card card-hover flex items-center gap-4 p-5"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <Phone size={21} />
                </div>
                <div>
                  <p className="text-[11px] font-black tracking-[0.18em] text-slate-400 uppercase">
                    Phone
                  </p>
                  <p className="text-sm font-bold text-navy-950">{p}</p>
                </div>
              </a>
            ))}

            <div className="card flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                <MapPin size={21} />
              </div>
              <div>
                <p className="text-[11px] font-black tracking-[0.18em] text-slate-400 uppercase">
                  Venue
                </p>
                <p className="text-sm font-bold text-navy-950">
                  {config.conference.venue || 'Venue to be announced'}
                </p>
                <p className="text-xs text-slate-500">{config.campus}</p>
                <p className="text-xs text-slate-500">
                  {config.institutionName}
                </p>
              </div>
            </div>

            <div className="card flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                <Clock size={21} />
              </div>
              <div>
                <p className="text-[11px] font-black tracking-[0.18em] text-slate-400 uppercase">
                  Office Hours
                </p>
                <p className="text-sm font-bold text-navy-950">
                  Mon – Fri, 9:00 AM – 4:30 PM
                </p>
                <p className="text-xs text-slate-500">
                  Via the organising committee
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-navy-950 px-6 py-5">
              <span className="text-sm font-bold text-white">Follow us</span>
              <SocialLinks size={18} />
            </div>
          </div>

          {/* FORM SECTION */}
          <div>
            {done ? (
              <div className="card overflow-hidden">
                <div className="bg-emerald-600 px-7 py-6 text-white">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={30} />
                    <h2 className="text-xl font-black">
                      {mode === 'application'
                        ? 'Application Received'
                        : 'Message Sent'}
                    </h2>
                  </div>
                </div>

                <div className="p-7">
                  <p className="text-sm leading-relaxed text-slate-700">
                    Thank you,{' '}
                    <strong>
                      {mode === 'application'
                        ? application.name
                        : contact.name}
                    </strong>
                    .{' '}
                    {mode === 'application'
                      ? 'Your application to join the EAMNHS 2027 Organising Committee has been successfully received. The MEDSAM Scientific Team will review your application and communicate further information through your provided email address.'
                      : 'Your message has been received and will be reviewed by the organising team.'}
                  </p>

                  <button
                    onClick={resetForm}
                    className="btn btn-outline-navy btn-sm mt-6"
                  >
                    {mode === 'application'
                      ? 'Submit Another Application'
                      : 'Send Another Message'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="card overflow-hidden">

                {/* FORM MODE SELECTOR */}
                <div className="grid grid-cols-2 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('contact')
                      setErrors({})
                      setFatal(null)
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-5 text-sm font-bold transition-colors ${
                      mode === 'contact'
                        ? 'border-b-2 border-gold-500 bg-navy-950 text-white'
                        : 'bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <Mail size={17} />
                    General Enquiry
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('application')
                      setErrors({})
                      setFatal(null)
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-5 text-sm font-bold transition-colors ${
                      mode === 'application'
                        ? 'border-b-2 border-gold-500 bg-navy-950 text-white'
                        : 'bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <Users size={17} />
                    Committee Application
                  </button>
                </div>

                <form onSubmit={onSubmit} noValidate className="p-6 sm:p-8">

                  {mode === 'contact' ? (
                    <>
                      <h2 className="text-lg font-bold text-navy-950">
                        Send us a message
                      </h2>
                      <p className="mt-1.5 text-sm text-slate-500">
                        We usually respond within 48 hours on weekdays.
                      </p>

                      {fatal && (
                        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                          {fatal}
                        </p>
                      )}

                      <div className="mt-6 grid gap-5 sm:grid-cols-2">
                        <Field label="Your name" required error={errors.name}>
                          <Input
                            value={contact.name}
                            onChange={setContactField('name')}
                            invalid={!!errors.name}
                            autoComplete="name"
                          />
                        </Field>

                        <Field label="Email" required error={errors.email}>
                          <Input
                            type="email"
                            value={contact.email}
                            onChange={setContactField('email')}
                            invalid={!!errors.email}
                            autoComplete="email"
                          />
                        </Field>

                        <Field label="Phone" error={errors.phone}>
                          <Input
                            type="tel"
                            value={contact.phone}
                            onChange={setContactField('phone')}
                            invalid={!!errors.phone}
                            placeholder="+254 7XX XXX XXX"
                          />
                        </Field>

                        <Field label="Subject" required error={errors.subject}>
                          <Input
                            value={contact.subject}
                            onChange={setContactField('subject')}
                            invalid={!!errors.subject}
                            placeholder="e.g. Registration question"
                          />
                        </Field>

                        <Field
                          label="Message"
                          required
                          error={errors.message}
                          className="sm:col-span-2"
                        >
                          <Textarea
                            rows={6}
                            value={contact.message}
                            onChange={setContactField('message')}
                            invalid={!!errors.message}
                          />
                        </Field>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mb-6">
                        <span className="text-xs font-black uppercase tracking-[0.16em] text-gold-700">
                          Call for applications
                        </span>
                        <h2 className="mt-2 text-xl font-black text-navy-950">
                          Join the Organising Committee
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          East African Maternal and Newborn Health Summit
                          (EAMNHS) 2027. Issued by the MEDSAM Scientific Team.
                        </p>
                      </div>

                      <div className="mb-6 rounded-xl border border-gold-200 bg-gold-50 p-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-navy-950">
                          <ClipboardList size={18} className="text-gold-700" />
                          Application deadline
                        </div>
                        <p className="mt-1 text-sm font-black text-red-700">
                          {config.committeeApplicationDeadline
  ? new Date(`${config.committeeApplicationDeadline}T00:00:00`).toLocaleDateString(
      'en-GB',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      },
    )
  : 'To be announced'}
                        </p>
                      </div>

                      {fatal && (
                        <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                          {fatal}
                        </p>
                      )}

                      <div className="grid gap-5 sm:grid-cols-2">

                        <Field label="Full name" required error={errors.name}>
                          <Input
                            value={application.name}
                            onChange={setApplicationField('name')}
                            invalid={!!errors.name}
                            autoComplete="name"
                            placeholder="Your full name"
                          />
                        </Field>

                        <Field label="Email address" required error={errors.email}>
                          <Input
                            type="email"
                            value={application.email}
                            onChange={setApplicationField('email')}
                            invalid={!!errors.email}
                            autoComplete="email"
                            placeholder="you@example.com"
                          />
                        </Field>

                        <Field label="Telephone number" required error={errors.phone}>
                          <Input
                            type="tel"
                            value={application.phone}
                            onChange={setApplicationField('phone')}
                            invalid={!!errors.phone}
                            placeholder="+254 7XX XXX XXX"
                          />
                        </Field>

                        <Field
                          label="University / Institution"
                          required
                          error={errors.institution}
                        >
                          <Input
                            value={application.institution}
                            onChange={setApplicationField('institution')}
                            invalid={!!errors.institution}
                            placeholder="University or institution"
                          />
                        </Field>

                        <Field
                          label="Course / Profession and Year of Study"
                          className="sm:col-span-2"
                        >
                          <Input
                            value={application.course}
                            onChange={setApplicationField('course')}
                            placeholder="e.g. MBChB, Year 2 / Medical Officer"
                          />
                        </Field>

                        <Field
                          label="Preferred Committee"
                          required
                          error={errors.committee}
                          className="sm:col-span-2"
                        >
                          <select
                            value={application.committee}
                            onChange={setApplicationField('committee')}
                            className={`form-input w-full ${
                              errors.committee ? 'border-red-500' : ''
                            }`}
                          >
                            <option value="">Select your preferred committee</option>
                            {Object.keys(COMMITTEES).map((committee) => (
                              <option key={committee} value={committee}>
                                {committee}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <Field
                          label="Preferred Role"
                          required
                          error={errors.role}
                          className="sm:col-span-2"
                        >
                          <select
                            value={application.role}
                            onChange={setApplicationField('role')}
                            disabled={!application.committee}
                            className={`form-input w-full ${
                              errors.role ? 'border-red-500' : ''
                            }`}
                          >
                            <option value="">
                              {application.committee
                                ? 'Select your preferred role'
                                : 'Select a committee first'}
                            </option>
                            {(COMMITTEES[application.committee] || []).map(
                              (role) => (
                                <option key={role} value={role}>
                                  {role}
                                </option>
                              ),
                            )}
                          </select>
                        </Field>

                        <Field
                          label="Relevant Skills and Experience"
                          required
                          error={errors.skills}
                          className="sm:col-span-2"
                        >
                          <Textarea
                            rows={4}
                            value={application.skills}
                            onChange={setApplicationField('skills')}
                            invalid={!!errors.skills}
                            placeholder="Describe skills relevant to your preferred committee..."
                          />
                        </Field>

                        <Field
                          label="Motivation Statement"
                          required
                          error={errors.motivation}
                          className="sm:col-span-2"
                        >
                          <Textarea
                            rows={5}
                            value={application.motivation}
                            onChange={setApplicationField('motivation')}
                            invalid={!!errors.motivation}
                            placeholder="Why would you like to join the EAMNHS 2027 Organising Committee?"
                          />
                        </Field>

                        <Field
                          label="Previous Leadership / Volunteering Experience"
                          className="sm:col-span-2"
                        >
                          <Textarea
                            rows={4}
                            value={application.experience}
                            onChange={setApplicationField('experience')}
                            placeholder="Describe any previous leadership, volunteering or organising experience. You may leave this blank if you have none."
                          />
                        </Field>
                      </div>

                      <p className="mt-5 text-xs leading-relaxed text-slate-500">
                        By submitting this application, you confirm that the
                        information provided is accurate and may be reviewed
                        by the MEDSAM Scientific Team for committee selection.
                      </p>
                    </>
                  )}

                  <div className="mt-7">
                    <Button type="submit" loading={submitting}>
                      <Send size={16} />
                      {submitting
                        ? 'Submitting…'
                        : mode === 'application'
                          ? 'Submit Application'
                          : 'Send Message'}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
