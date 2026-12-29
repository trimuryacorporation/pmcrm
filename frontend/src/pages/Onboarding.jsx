import { ArrowLeft, BadgeCheck, Building2, CheckCircle2, ChevronRight, Handshake, Laptop, LoaderCircle, Rocket, ShieldCheck, UserCheck, Users, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EXPERIENCE_OPTIONS, LANGUAGE_OPTIONS, PROJECT_TYPE_OPTIONS, availabilityOptions } from '../data/formOptions.js';
import { endpoints } from '../utils/api.js';
import MultiSearchableSelect from '../components/MultiSearchableSelect.jsx';
import LanguageTeamCounts from '../components/LanguageTeamCounts.jsx';

const profiles = {
  candidate: { title: 'Candidate', icon: UserCheck, description: 'Create your candidate profile and share your skills.' },
  vendor: { title: 'Vendor / Agency', icon: Building2, description: 'Register your agency, capacity and language coverage.' },
  freelancer: { title: 'Freelancer', icon: Users, description: 'Create your professional freelancer profile.' }
};

const requiredFields = {
  candidate: ['fullName', 'email', 'mobile', 'location', 'language', 'experience', 'availabilityStatus', 'candidateType'],
  vendor: ['agencyName', 'contactPerson', 'email', 'phone', 'address', 'location', 'languagesAvailable', 'projectTypes', 'teamCapacity', 'dailyProductionCapacity', 'rate'],
  freelancer: ['name', 'email', 'phone', 'location', 'language', 'projectTypes', 'experience', 'availability']
};

export default function Onboarding() {
  const [params, setParams] = useSearchParams();
  const initialType = params.get('type');
  const [type, setType] = useState(profiles[initialType] ? initialType : '');
  const [form, setForm] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function chooseType(nextType) { setType(nextType); setForm({}); setError(''); setParams({ type: nextType }); }
  function setValue(name, value) { setForm((current) => ({ ...current, [name]: value })); }
  async function submit(event) {
    event.preventDefault(); setSubmitting(true); setError('');
    const missing = requiredFields[type].find((field) => {
      const value = form[field];
      return value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length);
    });
    if (missing) { setError(`Please complete every required field before submitting. Missing: ${missing.replace(/([A-Z])/g, ' $1')}.`); setSubmitting(false); return; }
    if (['vendor', 'freelancer'].includes(type)) {
      const languages = type === 'vendor' ? form.languagesAvailable : form.language;
      const counts = form.languageTeamCounts || [];
      if (counts.length !== languages.length || counts.some((item) => !Number.isFinite(Number(item.teamCount)) || Number(item.teamCount) < 0)) { setError('Enter a team count for every selected language.'); setSubmitting(false); return; }
    }
    try { const result = await endpoints.onboard({ ...form, type }); setMessage(result.message); }
    catch (requestError) { setError(requestError.message); }
    finally { setSubmitting(false); }
  }

  const profile = profiles[type];
  return <main className="relative min-h-screen overflow-hidden bg-[#082c64] text-white">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_-10%,rgba(31,123,255,.78),transparent_34%),radial-gradient(circle_at_82%_18%,rgba(24,89,197,.72),transparent_28%),linear-gradient(135deg,#07368a_0%,#073271_58%,#082d66_100%)]" />
    <div className="absolute -left-24 bottom-[-220px] h-[420px] w-[720px] rotate-[-4deg] rounded-[50%] bg-[#0878dc]/20" />
    <div className="relative mx-auto min-h-screen max-w-[1200px] px-4 pb-6 pt-4 sm:px-7 lg:px-10">
      <header className="relative flex h-[62px] items-center justify-between rounded-[18px] bg-gradient-to-r from-white via-[#edf3ff] to-[#dbe8fb] px-4 text-slate-950 shadow-[0_14px_35px_rgba(2,20,57,.20)] sm:px-6">
        <div className="flex items-center">
          <span className="grid h-10 w-10 rotate-[30deg] place-items-center rounded-[10px] bg-[#eef5ff] text-[#2878f5] shadow-[0_5px_12px_rgba(37,99,235,.12)]"><Building2 className="h-6 w-6 -rotate-[30deg] fill-[#2878f5] stroke-white" /></span>
          <div className="ml-2 leading-tight"><p className="text-[13px] font-black text-[#17417d]">Enterprise CRM</p><p className="mt-0.5 text-[9px] font-bold text-[#49617e]">Grow Together</p></div>
          <span className="mx-4 hidden h-9 w-px bg-slate-300/70 sm:block" />
          <Link to="/login" className="hidden items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-700 sm:flex"><ArrowLeft className="h-4 w-4" /> Back to Login</Link>
        </div>
        <span className="flex h-10 items-center gap-2 rounded-[12px] border border-white/20 bg-gradient-to-r from-[#154eb3] to-[#315fbd] px-3 text-xs font-extrabold text-white shadow-[0_6px_16px_rgba(22,72,154,.22)] sm:px-4"><ShieldCheck className="h-4 w-4" /> Enterprise CRM</span>
      </header>

      {!type ? <>
        <section className="grid items-center gap-2 px-1 pt-4 md:grid-cols-[44%_56%] md:px-4 lg:px-10">
          <div className="relative z-10 pb-3">
            <div className="mb-3 inline-flex h-8 items-center gap-2 rounded-full border border-[#58a6ff]/30 bg-[#1d66b8]/40 px-4 text-[11px] font-black uppercase tracking-[.12em] text-[#86c7ff]">
              <Rocket className="h-4 w-4 fill-[#6bb8ff] text-[#6bb8ff]" /> Self-service onboarding
            </div>
            <h1 className="max-w-[520px] text-[38px] font-black leading-[1.02] tracking-[.01em] text-white sm:text-[46px] lg:text-[52px]">
              Join the Enterprise<br /><span className="bg-gradient-to-r from-[#5dc9ff] to-[#36a4f0] bg-clip-text text-transparent">CRM Network</span>
            </h1>
            <p className="mt-3 max-w-[430px] border-l-2 border-[#61c6ff] pl-3 text-[14px] font-medium leading-6 text-[#e5efff] sm:text-[16px]">Choose your profile type, complete your details,<br className="hidden sm:block" /> and submit your onboarding request securely.</p>
          </div>
          <OnboardingIllustration />
        </section>
        <TypeChooser onChoose={chooseType} />
        <div className="relative mx-auto mt-5 flex min-h-[68px] max-w-[760px] flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-[17px] border border-white/30 bg-gradient-to-r from-[#f5faff] to-[#dceafa] px-5 text-[11px] font-extrabold text-[#183a63] shadow-[0_12px_30px_rgba(2,20,57,.18)]">
          <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 fill-[#215dd7] text-white" /> Secure &amp; Trusted</span>
          <span className="hidden h-7 w-px bg-slate-300 sm:block" />
          <span className="flex items-center gap-2"><Zap className="h-5 w-5 fill-[#215dd7] text-[#215dd7]" /> Fast Onboarding</span>
          <span className="hidden h-7 w-px bg-slate-300 sm:block" />
          <span className="flex items-center gap-2"><Handshake className="h-5 w-5 fill-[#215dd7] text-[#215dd7]" /> Growing Network</span>
        </div>
      </> : message ? <SuccessCard message={message} /> : <section className="mx-auto mt-8 max-w-3xl rounded-2xl bg-white p-6 shadow-2xl shadow-slate-950/30 sm:p-8"><button onClick={() => { setType(''); setParams({}); }} className="mb-6 text-sm font-semibold text-indigo-600 hover:text-indigo-700">← Change profile type</button><div className="mb-7 flex items-center gap-4 border-b border-slate-100 pb-6"><span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><profile.icon className="h-6 w-6" /></span><div><h2 className="text-2xl font-black text-slate-950">{profile.title} onboarding</h2><p className="mt-1 text-sm text-slate-500">{profile.description}</p></div></div><form className="grid gap-5 sm:grid-cols-2" onSubmit={submit}><ProfileFields type={type} form={form} setValue={setValue} /><div className="sm:col-span-2"><p className="text-xs leading-5 text-slate-500">By submitting, you confirm that the details provided are accurate. {type !== 'candidate' && 'A password-setup link will be sent to your email.'}</p>{error && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm font-medium text-rose-700">{error}</p>}<button className="btn-primary mt-5 h-11 w-full sm:w-auto" disabled={submitting}>{submitting ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Submitting...</> : <>Submit onboarding <ChevronRight className="h-4 w-4" /></>}</button></div></form></section>}
    </div>
  </main>;
}

function OnboardingIllustration() {
  return <div className="relative h-[210px] overflow-hidden sm:h-[230px] lg:h-[260px]" aria-hidden="true">
    <div className="absolute bottom-1 left-[12%] h-[40px] w-[76%] rounded-[50%] border border-[#8de4ff]/50 bg-[#2a82c8]/20 shadow-[0_0_35px_rgba(74,201,255,.35)]" />
    <div className="absolute bottom-[24px] left-[19%] h-[18px] w-[66%] rounded-[50%] bg-[#76cdf4]/30 blur-[2px]" />
    <div className="absolute left-[25%] top-[24px] h-[220px] w-[55%] rotate-[-3deg] rounded-[8px] border-[5px] border-[#9ab8df] bg-gradient-to-br from-[#1d63b7] to-[#102f67] shadow-[0_20px_35px_rgba(2,22,70,.55)]">
      <div className="absolute inset-[10px] rounded-[4px] border border-[#75aeea]/50 bg-gradient-to-br from-[#2e73c3] to-[#143d7b]">
        <div className="absolute left-1/2 top-[35px] grid h-16 w-16 -translate-x-1/2 place-items-center rounded-full border-4 border-[#d0ebff] bg-[#f4fbff] text-[#1e64b6] shadow-lg"><Users className="h-10 w-10 fill-[#77aef1] text-[#1b55a2]" /></div>
        <div className="absolute bottom-[28px] left-[14%] right-[14%] space-y-2">
          <div className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-[#83dcff]" /><div className="h-2 flex-1 rounded-full bg-[#a4c9ed]/70" /></div>
          <div className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-[#83dcff]" /><div className="h-2 flex-1 rounded-full bg-[#a4c9ed]/70" /></div>
          <div className="ml-6 h-2 w-[60%] rounded-full bg-[#a4c9ed]/50" />
        </div>
      </div>
    </div>
    <div className="absolute bottom-[28px] left-[15%] h-[54px] w-[58%] skew-x-[18deg] rounded-[4px] border-b-[8px] border-r-[8px] border-[#aec5df] bg-[#dceafa] shadow-[0_15px_20px_rgba(2,28,75,.48)]" />
    <div className="absolute bottom-[20px] left-[29%] h-[12px] w-[45%] rounded-[50%] bg-[#071e49]/60 blur-[2px]" />
    <div className="absolute left-[6%] top-[38px] grid h-[74px] w-[74px] rotate-[-6deg] place-items-center rounded-[14px] border-2 border-[#78b9ff]/70 bg-gradient-to-br from-[#397dc8] to-[#174a8a] shadow-[0_12px_20px_rgba(5,38,91,.38)]"><Users className="h-9 w-9 fill-[#cfeaff] text-[#74baff]" /></div>
    <div className="absolute right-[5%] top-[92px] grid h-[68px] w-[68px] rotate-[8deg] place-items-center rounded-[12px] border-2 border-[#65aaff]/60 bg-gradient-to-br from-[#4e86d2] to-[#1e56a1] shadow-[0_12px_20px_rgba(5,38,91,.38)]"><Handshake className="h-9 w-9 text-white" /></div>
    <div className="absolute bottom-[68px] left-[10%] grid h-[54px] w-[54px] -rotate-[8deg] place-items-center rounded-[12px] border-2 border-[#75afff]/50 bg-[#2660aa] shadow-lg"><BadgeCheck className="h-8 w-8 fill-white text-[#2660aa]" /></div>
  </div>;
}

function TypeChooser({ onChoose }) {
  const cards = [
    { key: 'candidate', title: 'Candidate', description: 'Create your candidate profile and share your skills.', icon: UserCheck, iconWrap: 'bg-[#2374ee]', card: 'bg-gradient-to-br from-[#eff6ff] via-[#f9fbff] to-[#cfdef4]', color: 'bg-[#2367eb]' },
    { key: 'vendor', title: 'Vendor / Agency', description: 'Register your agency, capacity and language coverage.', icon: Building2, iconWrap: 'bg-[#7045eb]', card: 'bg-gradient-to-br from-[#f8f5ff] via-[#fbfaff] to-[#ddd6f4]', color: 'bg-[#7043e8]' },
    { key: 'freelancer', title: 'Freelancer', description: 'Create your professional freelancer profile.', icon: Laptop, iconWrap: 'bg-[#12ad72]', card: 'bg-gradient-to-br from-[#effbf7] via-[#fbfffd] to-[#d2eee7]', color: 'bg-[#12a87a]' }
  ];
  return <div className="mt-1 grid gap-3 px-1 md:grid-cols-3 lg:px-2">
    {cards.map((card) => <button key={card.key} onClick={() => onChoose(card.key)} className={`group relative h-[160px] overflow-hidden rounded-[16px] border border-white/80 px-5 text-left text-slate-950 shadow-[0_10px_24px_rgba(3,24,73,.20)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(3,24,73,.26)] ${card.card}`}>
      <span className={`absolute left-5 top-4 grid h-[50px] w-[50px] place-items-center rounded-full text-white shadow-[0_7px_14px_rgba(40,74,150,.18)] ${card.iconWrap}`}><card.icon className="h-7 w-7 fill-white/20" /></span>
      <div className="absolute right-2 top-0 h-[112px] w-[120px] opacity-90">
        {card.key === 'candidate' && <div className="absolute bottom-0 right-5 h-[100px] w-[82px] rounded-t-[42px] rounded-b-[24px] bg-gradient-to-b from-[#76aee9] to-[#1b4b8c]"><div className="absolute left-[27px] top-[20px] h-[34px] w-[34px] rounded-full bg-[#eebd91]" /><div className="absolute left-[23px] top-[10px] h-[22px] w-[42px] rounded-t-[22px] bg-[#202a3d]" /><div className="absolute bottom-0 left-[18px] h-[54px] w-[50px] rounded-t-[22px] bg-gradient-to-b from-[#f5f7fb] to-[#32649a]" /></div>}
        {card.key === 'vendor' && <div className="absolute bottom-0 right-3 h-[103px] w-[88px] rounded-t-[8px] bg-gradient-to-b from-[#a7baf0] to-[#5572ba] shadow-[10px_12px_20px_rgba(84,100,169,.18)]"><div className="absolute left-[-16px] bottom-0 h-[74px] w-[34px] bg-[#8fa9d8]" /><div className="absolute right-[-12px] bottom-0 h-[68px] w-[24px] bg-[#7191ca]" /><div className="absolute inset-x-[22px] top-[10px] bottom-[12px] grid grid-cols-2 gap-2"><span className="bg-[#5a77aa]" /><span className="bg-[#6f88b5]" /><span className="bg-[#5a77aa]" /><span className="bg-[#6f88b5]" /></div></div>}
        {card.key === 'freelancer' && <div className="absolute bottom-[-2px] right-2 h-[96px] w-[82px] rounded-t-[38px] bg-gradient-to-b from-[#80cfac] to-[#126d50]"><div className="absolute left-[25px] top-[12px] h-[36px] w-[36px] rounded-full bg-[#c99775]" /><div className="absolute left-[21px] top-[8px] h-[18px] w-[44px] rounded-t-[18px] bg-[#263b37]" /><div className="absolute bottom-[4px] left-[15px] h-[48px] w-[57px] rounded-t-[18px] bg-[#19a17a]" /><div className="absolute -right-[12px] bottom-[2px] h-[40px] w-[68px] -rotate-[12deg] rounded-[5px] border-4 border-[#2d75b5] bg-[#9ed0ee]" /></div>}
      </div>
      <div className="absolute left-5 right-[112px] top-[68px]">
        <h2 className="whitespace-nowrap text-[18px] font-black leading-5">{card.title}</h2>
        <p className="mt-2 text-[11px] font-semibold leading-[15px] text-slate-700">{card.description}</p>
      </div>
      <span className={`absolute bottom-2 left-5 inline-flex h-[32px] items-center gap-1.5 rounded-[8px] px-4 text-[12px] font-black text-white shadow-[0_6px_12px_rgba(45,63,139,.16)] ${card.color}`}>Continue <ChevronRight className="h-4 w-4" /></span>
    </button>)}
  </div>;
}

function ProfileFields({ type, form, setValue }) {
  const common = <><Input label="Email address" name="email" type="email" form={form} setValue={setValue} /><Input label="LinkedIn profile (optional)" name="linkedinUrl" required={false} form={form} setValue={setValue} /></>;
  const setLanguages = (field, languages) => {
    setValue(field, languages);
    setValue('languageTeamCounts', languages.map((language) => (form.languageTeamCounts || []).find((item) => item.language === language) || { language, teamCount: 0 }));
  };
  if (type === 'candidate') return <><Input label="Full name" name="fullName" required form={form} setValue={setValue} /><Input label="Mobile number" name="mobile" required form={form} setValue={setValue} />{common}<Input label="Location" name="location" form={form} setValue={setValue} /><Select label="Primary language" name="language" required options={LANGUAGE_OPTIONS} form={form} setValue={setValue} /><Select label="Experience" name="experience" options={EXPERIENCE_OPTIONS} form={form} setValue={setValue} /><Select label="Availability" name="availabilityStatus" options={availabilityOptions()} form={form} setValue={setValue} /><Select label="Candidate type" name="candidateType" options={['Individual', 'Team Member']} form={form} setValue={setValue} /><TextArea label="Notes (optional)" name="notes" form={form} setValue={setValue} /></>;
  if (type === 'vendor') return <><Input label="Agency / vendor name" name="agencyName" required form={form} setValue={setValue} /><Input label="Contact person" name="contactPerson" required form={form} setValue={setValue} />{common}<Input label="Phone number" name="phone" required form={form} setValue={setValue} /><Input label="Location" name="location" form={form} setValue={setValue} /><Input label="Address" name="address" form={form} setValue={setValue} /><div className="sm:col-span-2"><Multi label="Languages" name="languagesAvailable" options={LANGUAGE_OPTIONS} form={form} setValue={setValue} onChange={(languages) => setLanguages('languagesAvailable', languages)} /><div className="mt-3"><LanguageTeamCounts languages={form.languagesAvailable} value={form.languageTeamCounts} onChange={(value) => setValue('languageTeamCounts', value)} /></div></div><Multi label="Project types" name="projectTypes" options={PROJECT_TYPE_OPTIONS} form={form} setValue={setValue} /><Input label="Team capacity" name="teamCapacity" type="number" form={form} setValue={setValue} /><Input label="Daily production capacity" name="dailyProductionCapacity" form={form} setValue={setValue} /><Input label="Rate / pricing" name="rate" type="number" form={form} setValue={setValue} /><TextArea label="Notes (optional)" name="notes" form={form} setValue={setValue} /></>;
  return <><Input label="Full name" name="name" required form={form} setValue={setValue} />{common}<Input label="Phone number" name="phone" required form={form} setValue={setValue} /><Input label="Location" name="location" form={form} setValue={setValue} /><div className="sm:col-span-2"><Multi label="Languages" name="language" options={LANGUAGE_OPTIONS} form={form} setValue={setValue} onChange={(languages) => setLanguages('language', languages)} /><div className="mt-3"><LanguageTeamCounts languages={form.language} value={form.languageTeamCounts} onChange={(value) => setValue('languageTeamCounts', value)} /></div></div><Multi label="Project types" name="projectTypes" options={PROJECT_TYPE_OPTIONS} form={form} setValue={setValue} /><Select label="Experience" name="experience" options={EXPERIENCE_OPTIONS} form={form} setValue={setValue} /><Select label="Availability" name="availability" options={availabilityOptions()} form={form} setValue={setValue} /><Input label="Payment details (optional)" name="paymentDetails" form={form} setValue={setValue} /></>;
}

function Input({ label, name, type = 'text', required = true, form, setValue }) { return <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}{required && <span className="ml-1 text-rose-500">*</span>}</span><input className="input h-11" name={name} type={type} required={required} value={form[name] ?? ''} onChange={(event) => setValue(name, type === 'number' ? Number(event.target.value) : event.target.value)} /></label>; }
function Select({ label, name, options, required = true, form, setValue }) { return <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}{required && <span className="ml-1 text-rose-500">*</span>}</span><select className="input h-11" required={required} value={form[name] || ''} onChange={(event) => setValue(name, event.target.value)}><option value="">Select {label}</option>{options.map((option) => { const item = typeof option === 'object' ? option : { value: option, label: option }; return <option key={item.value} value={item.value}>{item.label}</option>; })}</select></label>; }
function Multi({ label, name, options, form, setValue, onChange }) { return <div className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span><MultiSearchableSelect value={form[name] || []} options={options} placeholder={`Search and select ${label.toLowerCase()}`} noResultsText={`No ${label.toLowerCase()} found`} onChange={(value) => (onChange || ((next) => setValue(name, next)))(value)} /><span className="mt-1 block text-xs text-slate-500">Search and click an option to add it. Use × to remove.</span></div>; }
function TextArea({ label, name, form, setValue }) { return <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span><textarea className="input min-h-24 resize-y" value={form[name] || ''} onChange={(event) => setValue(name, event.target.value)} /></label>; }
function SuccessCard({ message }) { return <section className="mx-auto mt-10 max-w-lg rounded-2xl bg-white p-8 text-center shadow-2xl shadow-slate-950/30"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></span><h2 className="mt-5 text-2xl font-black text-slate-950">Submission received</h2><p className="mt-3 text-sm leading-6 text-slate-600">{message}</p><Link className="btn-primary mt-7" to="/login">Go to CRM login</Link></section>; }
