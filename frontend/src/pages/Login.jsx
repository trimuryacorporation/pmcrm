import { BarChart3, CheckCircle2, ClipboardList, Eye, EyeOff, LockKeyhole, LogIn, Mail, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const highlights = [
  { icon: ClipboardList, first: 'Plan', second: 'Projects' },
  { icon: BarChart3, first: 'Track', second: 'Progress' },
  { icon: Users, first: 'Collaborate', second: 'Effectively' },
  { icon: CheckCircle2, first: 'Deliver', second: 'Success' }
];

export default function Login() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function submit(event) {
    event.preventDefault();
    if (!email || !password) return toast.error('Email and password are required');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#eff4fa] text-[#0b2a5b]">
      <div className="absolute inset-0 hidden min-[900px]:block">
        <div className="absolute inset-y-0 left-0 w-[64%] bg-[#082c61]">
          <div className="absolute inset-y-0 right-0 w-[48%] bg-[url('/branding/pmo-office-scene.jpg')] bg-cover bg-[center_48%]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#082852_0%,rgba(8,40,82,.94)_27%,rgba(8,40,82,.58)_52%,rgba(8,40,82,.08)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-[27%] bg-gradient-to-t from-[#062454]/45 to-transparent" />
        </div>
        <div className="absolute inset-y-0 right-0 w-[43%] bg-gradient-to-br from-[#f7faff] via-[#eaf0f8] to-[#e2eaf4] [clip-path:polygon(17%_0,100%_0,100%_100%,0_100%)]" />
      </div>

      <section className="relative hidden min-h-screen min-[900px]:block">
        <div className="absolute left-[4.5%] top-[13.5%] z-10 text-white">
          <p className="text-[22px] font-medium leading-7">Welcome to</p>
          <h1 className="mt-1 whitespace-nowrap text-[44px] font-extrabold leading-[1.08] tracking-[-1.2px] xl:text-[48px]">Trimurya <span className="text-[#ffb624]">PMO</span></h1>
          <span className="mt-2 block h-[4px] w-[63px] rounded-full bg-[#ffb624]" />
          <p className="mt-3 text-[16px] leading-[23px] text-white/95">Drive projects. Enable teams.<br />Achieve goals together.</p>
        </div>

        <div className="absolute left-[4.5%] top-[47.5%] z-10 grid w-[37%] max-w-[390px] grid-cols-4 divide-x divide-white/45">
          {highlights.map(({ icon: Icon, first, second }) => (
            <div key={first} className="flex flex-col items-center px-2 text-center text-white">
              <span className="grid h-[48px] w-[48px] place-items-center rounded-full border border-white/15 bg-[#1a477e]/70 shadow-[0_4px_12px_rgba(2,20,50,.22)]">
                <Icon className="h-[24px] w-[24px]" strokeWidth={2.2} />
              </span>
              <span className="mt-1.5 text-[12px] font-medium leading-[15px]">{first}<br />{second}</span>
            </div>
          ))}
        </div>

        <div className="absolute bottom-[48px] left-0 h-[120px] w-[66%] bg-gradient-to-tr from-[#06204c]/55 to-transparent [clip-path:polygon(0_0,100%_100%,0_100%)]" />
        <div className="absolute bottom-[48px] left-0 h-[120px] w-[65%] bg-[#f7ad12] [clip-path:polygon(0_0,100%_90%,100%_100%,0_10%)]" />
      </section>

      <section className="relative z-10 flex min-h-screen items-center justify-center px-5 py-10 min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:bottom-[48px] min-[900px]:min-h-0 min-[900px]:left-[63.4%] min-[900px]:right-[2.4%] min-[900px]:px-0 min-[900px]:py-0">
        <form onSubmit={submit} className="w-full max-w-[390px] rounded-[12px] border border-white/75 bg-white/80 px-7 pb-6 pt-5 shadow-[0_12px_30px_rgba(24,49,82,.17)] backdrop-blur-sm sm:px-8 sm:pb-7 sm:pt-5">
          <div className="text-center">
            <div className="inline-flex items-start justify-center gap-1 font-serif text-[28px] font-bold leading-none tracking-[2px] text-[#0a2b67] sm:text-[30px]">
              TRIMURYA<span className="mt-0.5 text-[13px] text-[#edaa19]">✦</span>
            </div>
            <div className="mx-auto mt-1 flex max-w-[280px] items-center gap-2">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d7a338]" />
              <span className="font-serif text-[13px] font-bold tracking-[4px] text-[#bf8411]">CORPORATION</span>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d7a338]" />
            </div>
          </div>

          <h2 className="mt-5 text-[26px] font-extrabold leading-tight tracking-[-.6px] text-[#0a2e68]">Login to PMO</h2>
          <p className="mt-1 text-[12px] text-[#17345d]">Access your project management workspace</p>

          <label className="mt-5 block">
            <span className="mb-1 flex items-center gap-3 text-[12px] font-semibold text-[#132c50]">
              <Mail className="h-[15px] w-[15px] fill-[#0c2d5b] text-white" /> Email Address
            </span>
            <input
              className="h-[39px] w-full rounded-[6px] border border-[#d6dfec] bg-[#f2f6fc] px-3 text-[12px] text-[#263954] outline-none transition placeholder:text-[#77869c] focus:border-[#3d6eae] focus:bg-white focus:ring-2 focus:ring-[#c8d9ef]"
              type="email"
              autoComplete="username"
              placeholder="you@trimuryacorporation.in"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="mt-3 block">
            <span className="mb-1 flex items-center gap-3 text-[12px] font-semibold text-[#132c50]">
              <LockKeyhole className="h-[14px] w-[14px] fill-[#0c2d5b] text-white" /> Password
            </span>
            <span className="flex h-[39px] items-center rounded-[6px] border border-[#d6dfec] bg-[#f2f6fc] px-3 focus-within:border-[#3d6eae] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#c8d9ef]">
              <input
                className="min-w-0 flex-1 bg-transparent text-[12px] text-[#263954] outline-none placeholder:text-[#77869c]"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button type="button" onClick={() => setShowPassword((current) => !current)} className="ml-2 text-[#173861] hover:text-[#3771bd]" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="h-[15px] w-[15px]" /> : <Eye className="h-[15px] w-[15px]" />}
              </button>
            </span>
          </label>

          <div className="mt-2 text-right">
            <Link className="text-[11px] font-semibold text-[#0647bb] hover:underline" to="/forgot-password">Forgot password?</Link>
          </div>
          <button className="mt-3 flex h-[37px] w-full items-center justify-center gap-3 rounded-[5px] bg-[#082b64] text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#104082] disabled:cursor-not-allowed disabled:opacity-60" disabled={loading}>
            <LogIn className="h-[15px] w-[15px]" />{loading ? 'Signing in...' : 'Login'}
          </button>
        </form>
      </section>

      <footer className="absolute inset-x-0 bottom-0 z-20 hidden h-[48px] items-center justify-between border-t border-white/10 bg-[#071f4c] px-[3.2%] text-[10px] text-white/90 min-[900px]:flex">
        <span>© 2025 Trimurya Corporation. All rights reserved.</span>
        <span className="absolute left-1/2 -translate-x-1/2 border-x border-white/40 px-[7%] py-1">Project Management Office</span>
        <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" />Your data is safe with us</span>
        <span className="absolute bottom-0 right-0 h-[32px] w-[9%] bg-[#f1a512] [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
      </footer>
    </main>
  );
}
