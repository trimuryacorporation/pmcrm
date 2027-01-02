import { ArrowRight, BriefcaseBusiness, ShieldCheck, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';

export default function LandingPage() {
  return <main className="relative min-h-screen overflow-hidden bg-[#07152f] text-white">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(75,114,201,.28),transparent_36%),linear-gradient(135deg,#081a3d_0%,#07152f_58%,#09172f_100%)]" />
    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/10" />

    <header className="relative z-10 mx-auto flex h-[76px] max-w-[1180px] items-center justify-between px-5 sm:px-8">
      <div className="w-[188px] rounded-md bg-white px-3 py-2 shadow-lg shadow-slate-950/20 sm:w-[215px]">
        <BrandLogo linked />
      </div>
      <Link className="inline-flex h-10 items-center rounded-lg border border-white/15 bg-white/[0.06] px-4 text-sm font-bold text-slate-100 shadow-sm backdrop-blur transition hover:border-white/25 hover:bg-white/10" to="/login">
        Secure login
      </Link>
    </header>

    <section className="relative z-10 mx-auto flex min-h-[390px] max-w-[1180px] items-center justify-center px-5 pb-12 pt-10 text-center sm:px-8 sm:pb-16 sm:pt-14 lg:min-h-[430px]">
      <div className="mx-auto max-w-[900px]">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.24em] text-[#95aef6] sm:text-xs">
          Project management &amp; workforce coordination
        </p>
        <h1 className="mx-auto mt-5 max-w-[820px] text-[38px] font-black leading-[1.08] tracking-[-0.035em] text-white sm:text-[52px] lg:text-[64px]">
          A project management CRM<br className="hidden sm:block" /> for your people and delivery.
        </h1>
        <p className="mx-auto mt-5 max-w-[720px] text-[14px] leading-7 text-[#ccd6ea] sm:text-[16px] sm:leading-8">
          Trimurya Enterprise CRM brings project tracking, employee coordination, vendor and freelancer management, candidate records, tasks and payment workflows into one secure workspace.
        </p>
        <Link className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-[#3d63de] px-5 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(45,82,190,.32)] transition hover:-translate-y-0.5 hover:bg-[#4a70eb] sm:px-6" to="/login">
          Access your workspace <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>

    <section aria-labelledby="platform-features" className="relative z-10 mx-auto max-w-[1180px] px-5 pb-14 sm:px-8 sm:pb-16">
      <h2 id="platform-features" className="mb-7 text-center text-[20px] font-black tracking-tight text-white sm:text-[24px]">
        Project and workforce management in one platform
      </h2>
      <div className="grid gap-4 md:grid-cols-3 md:gap-5">
        <Feature icon={BriefcaseBusiness} title="Project tracking" text="Track project assignments, deadlines, status and operational progress in one place." />
        <Feature icon={UsersRound} title="Workforce and partner management" text="Coordinate employees, vendors, freelancers and candidate records through a shared CRM workspace." />
        <Feature icon={ShieldCheck} title="Tasks, payments and access control" text="Manage task workflows and payment records while using role-based access to protect business information." />
      </div>
    </section>
  </main>;
}

function Feature({ icon: Icon, title, text }) {
  return <article className="min-h-[190px] rounded-xl border border-white/[0.11] bg-white/[0.045] p-6 shadow-[0_18px_45px_rgba(2,8,23,.14)] backdrop-blur-sm transition hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.07]">
    <span className="grid h-11 w-11 place-items-center rounded-lg border border-white/10 bg-[#6684d8]/10 text-[#9bb0ef]">
      <Icon className="h-5 w-5" strokeWidth={1.8} />
    </span>
    <h3 className="mt-5 text-[17px] font-extrabold leading-snug text-white">{title}</h3>
    <p className="mt-2.5 text-[13px] leading-6 text-[#aeb9cf]">{text}</p>
  </article>;
}