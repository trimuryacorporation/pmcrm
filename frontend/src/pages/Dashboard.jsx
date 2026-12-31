import { Activity, Briefcase, Building2, CheckCircle2, Clock3, Download, IndianRupee, KeyRound, Languages, Mail, RefreshCw, Search, ShieldCheck, UserCheck, Users, WalletCards, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { endpoints } from '../utils/api.js';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import ProjectApplicantsModal from '../components/ProjectApplicantsModal.jsx';

const palette = ['#2563eb', '#4f46e5', '#7c3aed', '#14b8a6', '#f97316'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [passwordStatus, setPasswordStatus] = useState('');
  const [sendingInviteId, setSendingInviteId] = useState('');
  const [languageQuery, setLanguageQuery] = useState('');
  const [selectedProjectApplicants, setSelectedProjectApplicants] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  async function loadDashboard() {
    const response = await endpoints.dashboard();
    setData(response);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function refreshDashboard() {
    setRefreshing(true);
    try {
      await loadDashboard();
      toast.success('Dashboard refreshed');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRefreshing(false);
    }
  }

  if (!data) return <Loading />;
  const cards = data.cards || {};
  const monthly = data.monthlyProjects?.map((item) => ({ month: item._id, projects: item.projects, completed: item.completed })) || [];
  const summary = data.statusSummary?.map((item) => ({ name: item._id, value: item.count })) || [];
  const languageSummary = data.languageSummary || [];
  const languageSearch = languageQuery.trim().toLowerCase();
  const filteredLanguageSummary = languageSummary.filter((item) => item.language.toLowerCase().includes(languageSearch));
  const passwordSetup = data.passwordSetup || { summary: [], records: [] };
  const selectedPasswordRecords = passwordSetup.records.filter((item) => item.status === passwordStatus);
  const isAdmin = ['super_admin', 'admin'].includes(user?.role);
  const isPartner = ['vendor', 'freelancer', 'candidate'].includes(user?.role);
  const canViewFullDashboard = isAdmin || (!isPartner && Boolean(user?.accessPermissions?.['dashboard-full']?.view));
  const canViewDashboardCard = (key, fallback) => {
    const card = { 'total-projects': 'totalProjects', 'live-projects': 'activeProjects', 'completed-projects': 'completedProjects', 'pending-projects': 'pendingProjects', candidates: 'totalCandidates', vendors: 'totalVendors', freelancers: 'totalFreelancers', employees: 'totalEmployees' }[key];
    if (user?.role === 'super_admin') return true;
    if (typeof data.dashboardAccess?.cards?.[card] === 'boolean') return data.dashboardAccess.cards[card];
    const permission = user?.accessPermissions?.[`dashboard-card-${key}`];
    return typeof permission?.view === 'boolean' ? permission.view : canViewFullDashboard || fallback;
  };
  const canViewProjectApplications = !isPartner && (canViewFullDashboard || Boolean(user?.accessPermissions?.['project-applications']?.view));
  const canViewPasswordSetup = !isPartner && (canViewFullDashboard || Boolean(user?.accessPermissions?.['password-setup-status']?.view));
  const applicantsByProject = (data.projectApplications || []).reduce((groups, application) => {
    const project = application.project;
    if (!project?._id) return groups;
    const id = String(project._id);
    if (!groups[id]) groups[id] = { project, applications: [] };
    groups[id].applications.push(application);
    return groups;
  }, {});
  const projectApplicantGroups = Object.values(applicantsByProject);

  async function sendSetupEmail(person, { silent = false } = {}) {
    if (!person.profileId) {
      if (!silent) toast.error('This account is not linked to a person profile.');
      return false;
    }
    setSendingInviteId(person.id);
    try {
      const response = person.resource === 'employees'
        ? await endpoints.inviteEmployee(person.profileId)
        : await endpoints.invitePerson(person.resource, person.profileId);
      if (!silent) toast.success(response.message);
      return true;
    } catch (error) {
      if (!silent) toast.error(error.message);
      return false;
    } finally {
      setSendingInviteId('');
    }
  }

  return (
    <>
      <header className="relative mb-4 overflow-hidden rounded-xl border border-blue-100 bg-gradient-to-r from-[#f1f6ff] via-[#eef6ff] to-[#dceeff] px-5 py-4 shadow-sm">
        <svg aria-hidden="true" viewBox="0 0 360 145" className="pointer-events-none absolute bottom-0 right-24 hidden h-full max-h-36 w-[360px] lg:block">
          <circle cx="270" cy="27" r="85" fill="#d6e8ff" />
          <circle cx="322" cy="112" r="53" fill="#c6e1ff" />
          <path d="M8 145c29-32 58-38 91-25 34 14 49 9 76-5 33-18 54-19 83 2v28H8Z" fill="#dff4ff" />
          <rect x="44" y="24" width="72" height="87" rx="9" fill="#fff" stroke="#60a5fa" strokeWidth="2" />
          <rect x="53" y="35" width="53" height="7" rx="3.5" fill="#bfdbfe" />
          <circle cx="58" cy="58" r="4" fill="#3b82f6" />
          <path d="M68 58h30M68 70h25M58 84h4m6 0h30" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" />
          <path d="M250 145c4-36 17-57 43-59 28-2 42 21 47 59h-90Z" fill="#2563eb" />
          <path d="M263 95c3-14 16-22 31-20 13 2 21 12 20 25l-4 23h-44l-3-28Z" fill="#1e3a8a" />
          <ellipse cx="288" cy="74" rx="16" ry="19" fill="#f2bc91" />
          <path d="M272 70c2-17 18-25 32-17 8 4 11 11 10 20-6-2-10-7-12-13-5 7-16 11-30 10Z" fill="#172554" />
          <path d="M225 143h113l-10-47h-82l-21 47Z" fill="#0f2a58" />
          <path d="M235 137h88l-7-34h-65l-16 34Z" fill="#60a5fa" />
          <path d="M28 142c4-19 9-27 16-35m-4 29c-9-11-15-17-24-20m31 8c5-12 10-17 18-20" stroke="#0f9f88" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div className="relative z-10 flex min-h-[92px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-xl lg:max-w-[58%]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700">Project Management Office</p>
            <h1 className="mt-1 text-2xl font-black leading-tight text-slate-950 sm:text-3xl">Enterprise Dashboard</h1>
            <p className="mt-1 text-xs text-slate-600">Live operational analytics from MongoDB across projects, people, workload, deadlines, and payments.</p>
          </div>
          <button className="btn-secondary self-start sm:self-center" disabled={refreshing} onClick={refreshDashboard}><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />{refreshing ? 'Refreshing...' : 'Refresh'}</button>
        </div>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {canViewDashboardCard('total-projects', !isPartner) && <DashboardMetricCard label="Total Projects" value={cards.totalProjects} icon={Briefcase} to="/projects" tone="blue" />}
        {canViewDashboardCard('live-projects', !isPartner) && <DashboardMetricCard label="Live Projects" value={cards.activeProjects} icon={Activity} to="/projects?status=Live" tone="green" />}
        {canViewDashboardCard('completed-projects', !isPartner) && <DashboardMetricCard label="Completed Projects" value={cards.completedProjects} icon={CheckCircle2} to="/projects?status=Completed" tone="purple" />}
        {canViewDashboardCard('pending-projects', !isPartner) && <DashboardMetricCard label="Pending Projects" value={cards.pendingProjects} icon={Clock3} to="/projects?status=Pre-Sale,Not%20Live,On%20Hold,Draft" tone="amber" />}
        {canViewDashboardCard('candidates', false) && <DashboardMetricCard label="Candidates" value={cards.totalCandidates} icon={UserCheck} to="/candidates" tone="blue" />}
        {canViewDashboardCard('vendors', user?.role === 'vendor') && <DashboardMetricCard label="Vendors" value={cards.totalVendors} icon={Building2} to="/vendors" tone="purple" />}
        {canViewDashboardCard('freelancers', user?.role === 'freelancer') && <DashboardMetricCard label="Freelancers" value={cards.totalFreelancers} icon={Users} to="/freelancers" tone="cyan" />}
        {canViewDashboardCard('employees', user?.role === 'employee') && <DashboardMetricCard label="Employees" value={cards.totalEmployees} icon={Users} to="/employees" tone="navy" />}
      </div>

      {canViewPasswordSetup && passwordSetup.summary.length > 0 && <div className="card mt-3 p-3 sm:p-4">
        <div className="mb-3 flex items-center gap-2"><KeyRound className="h-5 w-5 text-blue-600" /><div><h3 className="text-sm font-bold text-slate-950">Password Setup Status</h3><p className="mt-0.5 text-[10px] text-slate-600">Click a status to view the people in that group.</p></div></div>
        <div className="grid gap-2 sm:grid-cols-3">
          {passwordSetup.summary.map((item) => {
            const style = item.status === 'Password set'
              ? { container: 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-emerald-100/70', icon: 'bg-emerald-600', text: 'text-emerald-700', Icon: ShieldCheck }
              : item.status === 'Setup pending'
                ? { container: 'border-amber-200 bg-gradient-to-r from-amber-50 to-orange-100/70', icon: 'bg-amber-500', text: 'text-amber-700', Icon: Clock3 }
                : { container: 'border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-100/70', icon: 'bg-blue-600', text: 'text-blue-700', Icon: X };
            const StatusIcon = style.Icon;
            return <button key={item.status} type="button" onClick={() => setPasswordStatus(item.status)} className={`flex min-h-[70px] items-center gap-3 rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${style.container}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white shadow-sm ${style.icon}`}><StatusIcon className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-slate-800">{item.status}</span>
                <span className="mt-0.5 block text-xl font-black leading-none text-slate-950">{item.count}</span>
                <span className={`mt-1 block text-[10px] font-semibold ${style.text}`}>View people →</span>
              </span>
            </button>;
          })}
        </div>
      </div>}

      {canViewProjectApplications && <div className="card mt-4 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-600 text-white shadow-sm"><Briefcase className="h-4 w-4" /></span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-950">Project Applications</h3>
              <p className="mt-0.5 truncate text-[10px] text-slate-600">See who applied to each project. Click a project to view applicant details.</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-blue-100 bg-white/80 px-3 py-1 text-xs font-bold text-blue-700">{data.projectApplications?.length || 0} total</span>
        </div>
        <div className="p-4">
          {projectApplicantGroups.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{projectApplicantGroups.map(({ project, applications }) => <button key={project._id} type="button" onClick={() => setSelectedProjectApplicants({ project, applications })} className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50 hover:shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-bold text-slate-900">{project.name}</p><p className="mt-1 text-xs font-semibold text-indigo-600">{project.code || 'Project'}</p></div><span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-700">{applications.length} applied</span></div><div className="mt-4 flex -space-x-1.5 overflow-hidden">{applications.slice(0, 5).map((application) => <span key={application._id} title={application.applicant?.name || application.applicant?.email || 'Applicant'} className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-bold text-slate-700">{(application.applicant?.name || application.applicant?.email || '?').slice(0, 1).toUpperCase()}</span>)}{applications.length > 5 && <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-indigo-600 text-[10px] font-bold text-white">+{applications.length - 5}</span>}</div><p className="mt-3 text-xs font-semibold text-indigo-700">View applicants →</p></button>)}</div> : <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">No project applications received yet.</p>}
        </div>
      </div>}

      {canViewFullDashboard && <div className="card mt-4 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-600 text-white shadow-sm"><WalletCards className="h-4 w-4" /></span>
          <div className="min-w-0"><h3 className="text-sm font-bold text-slate-950">Payment Recipients</h3><p className="mt-0.5 text-[10px] text-slate-600">Vendor and Freelancer payment details. Add the transaction ID while recording a payment to show it here.</p></div>
        </div>
        {(data.paymentRecipients || []).length ? <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Transaction ID</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Mobile</th><th className="px-5 py-3 text-right">Amount</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{data.paymentRecipients.map((recipient) => <tr key={recipient.id} className="text-slate-700"><td className="px-5 py-3 font-semibold text-slate-900">{recipient.name}</td><td className="px-5 py-3"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{recipient.type}</span></td><td className="px-5 py-3 font-mono text-xs text-slate-600">{recipient.transactionId}</td><td className="px-5 py-3">{recipient.email}</td><td className="px-5 py-3">{recipient.phone}</td><td className="px-5 py-3 text-right font-semibold">₹{Number(recipient.amount || 0).toLocaleString('en-IN')}</td><td className="px-5 py-3"><StatusBadge value={recipient.status} /></td></tr>)}</tbody></table></div> : <p className="m-5 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">No Vendor or Freelancer payment records yet.</p>}
      </div>}
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-blue-50 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white shadow-sm"><Activity className="h-4 w-4" /></span>
              <div><h3 className="text-sm font-bold text-slate-950">Monthly Project Analytics</h3><p className="mt-0.5 text-[10px] text-slate-600">Projects created and completed by month.</p></div>
            </div>
            <StatusBadge value={`${data.completionPercentage}% Completed`} />
          </div>
          <div className="h-80 p-3">
            <ResponsiveContainer>
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="projects" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="projects" stroke="#4f46e5" fill="url(#projects)" strokeWidth={3} />
                <Area type="monotone" dataKey="completed" stroke="#14b8a6" fill="#14b8a622" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card overflow-hidden">
          <div className="flex items-center gap-3 border-b border-violet-100 bg-gradient-to-r from-violet-50 to-fuchsia-50 px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-600 text-white shadow-sm"><CheckCircle2 className="h-4 w-4" /></span>
            <div><h3 className="text-sm font-bold text-slate-950">Project Status Summary</h3><p className="mt-0.5 text-[10px] text-slate-600">Projects grouped by their current status.</p></div>
          </div>
          <div className="h-80 p-3">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={summary} dataKey="value" nameKey="name" innerRadius={68} outerRadius={108} paddingAngle={4}>
                  {summary.map((entry, index) => (
                    <Cell key={entry.name} fill={palette[index % palette.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {canViewFullDashboard && <div className="card mt-4 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-cyan-100 bg-gradient-to-r from-cyan-50 to-sky-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cyan-600 text-white shadow-sm"><Languages className="h-4 w-4" /></span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-950">Language-wise Resource Availability</h3>
              <p className="mt-0.5 text-[10px] text-slate-600">Candidates, vendors and freelancers available for each language.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-100 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-cyan-800">{filteredLanguageSummary.length} of {languageSummary.length} languages</span>
            <label className="relative block w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input aria-label="Filter languages" className="input h-9 pl-9 text-xs" value={languageQuery} onChange={(event) => setLanguageQuery(event.target.value)} placeholder="Filter languages..." />
            </label>
          </div>
        </div>
        <div className="p-4">
        {languageSummary.length ? filteredLanguageSummary.length ? (
          <>
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={filteredLanguageSummary.slice(0, 12)} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="language" tick={{ fontSize: 11 }} interval={0} angle={-24} textAnchor="end" height={76} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="candidates" name="Candidates" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="vendors" name="Vendors" fill="#9333ea" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="freelancers" name="Freelancers" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="scrollbar-thin mt-5 overflow-x-auto rounded-lg border border-slate-100">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr><th className="px-4 py-3">Language</th><th className="px-4 py-3 text-center">Candidates</th><th className="px-4 py-3 text-center">Vendors</th><th className="px-4 py-3 text-center">Freelancers</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLanguageSummary.map((item) => (
                    <tr key={item.language} className="text-slate-700 hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{item.language}</td>
                      <td className="px-4 py-3 text-center"><LanguageCountLink module="candidates" language={item.language} count={item.candidates} /></td>
                      <td className="px-4 py-3 text-center"><LanguageCountLink module="vendors" language={item.language} count={item.vendors} /></td>
                      <td className="px-4 py-3 text-center"><LanguageCountLink module="freelancers" language={item.language} count={item.freelancers} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : <p className="rounded-lg border border-dashed border-cyan-200 bg-cyan-50/50 p-6 text-center text-sm text-slate-500">No languages match “{languageQuery}”.</p> : <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">No language data has been added yet.</p>}
        </div>
      </div>}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h3 className="mb-4 font-bold text-slate-950">Recent Activities</h3>
          <div className="space-y-3">
            {data.recentActivities.map((item) => (
              <div key={`${item.title}-${item.date}`} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <div>
                  <p className="font-semibold text-slate-800">{item.title}</p>
                  <p className="text-sm text-slate-500">{item.meta}</p>
                </div>
                <span className="text-sm font-bold text-indigo-600">{item.progress}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          {canViewFullDashboard && <><StatCard label="Pending Payments" value={`₹${cards.pendingPayments.toLocaleString('en-IN')}`} icon={IndianRupee} accent="from-rose-500 to-orange-500" />
          <StatCard label="Paid Payments" value={`₹${cards.paidPayments.toLocaleString('en-IN')}`} icon={IndianRupee} accent="from-emerald-500 to-teal-600" /></>}
          <div className="card p-5">
            <h3 className="mb-4 font-bold text-slate-950">Upcoming Deadlines</h3>
            <div className="space-y-3">
              {data.upcomingDeadlines.map((project) => (
                <div key={project._id} className="rounded-lg bg-slate-50 p-3">
                  <p className="font-semibold text-slate-800">{project.name}</p>
                  <p className="text-sm text-slate-500">{new Date(project.endDate).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {passwordStatus && <PasswordStatusModal status={passwordStatus} records={selectedPasswordRecords} sendingInviteId={sendingInviteId} onSendSetupEmail={sendSetupEmail} onClose={() => setPasswordStatus('')} />}
      {selectedProjectApplicants && <ProjectApplicantsModal applications={selectedProjectApplicants.applications} onClose={() => setSelectedProjectApplicants(null)} />}
    </>
  );
}

function DashboardMetricCard({ label, value, icon: Icon, to, tone }) {
  const tones = {
    blue: { icon: 'from-blue-500 to-blue-700', glow: 'bg-blue-100' },
    green: { icon: 'from-emerald-500 to-green-600', glow: 'bg-emerald-100' },
    purple: { icon: 'from-purple-500 to-violet-600', glow: 'bg-purple-100' },
    amber: { icon: 'from-amber-500 to-orange-500', glow: 'bg-amber-100' },
    cyan: { icon: 'from-cyan-500 to-teal-500', glow: 'bg-cyan-100' },
    navy: { icon: 'from-slate-800 to-blue-950', glow: 'bg-blue-100' }
  };
  const colors = tones[tone] || tones.blue;

  return (
    <Link to={to} className="group relative block min-h-[76px] overflow-hidden rounded-lg border border-blue-100 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-100">
      <span aria-hidden="true" className={`pointer-events-none absolute -bottom-8 -left-3 h-16 w-40 rounded-[100%] opacity-70 ${colors.glow}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -bottom-10 right-2 h-16 w-24 rounded-[100%] opacity-60 ${colors.glow}`} />
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-medium text-slate-600 sm:text-xs">{label}</p>
          <p className="mt-1 text-xl font-black leading-none text-slate-950 sm:text-2xl">{value ?? 0}</p>
          <p className="mt-1.5 text-[9px] font-semibold text-blue-700 sm:text-[10px]">View details →</p>
        </div>
        {Icon && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white shadow-sm ${colors.icon}`}><Icon className="h-4 w-4" /></span>}
      </div>
    </Link>
  );
}

function PasswordStatusModal({ status, records, sendingInviteId, onSendSetupEmail, onClose }) {
  const [roleFilter, setRoleFilter] = useState('');
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(null);
  const canSendEmail = status !== 'Password set';
  const filteredRecords = roleFilter ? records.filter((person) => person.role === roleFilter) : records;
  const emailRecipients = filteredRecords.filter((person) => person.profileId);

  async function sendAllSetupEmails() {
    if (bulkSending || sendingInviteId) return;
    if (!emailRecipients.length) {
      toast.error('No people with linked profiles are available to email.');
      return;
    }
    setBulkSending(true);
    setBulkProgress({ sent: 0, total: emailRecipients.length });
    let sent = 0;
    let failed = 0;
    try {
      for (const person of emailRecipients) {
        const succeeded = await onSendSetupEmail(person, { silent: true });
        if (succeeded) sent += 1;
        else failed += 1;
        setBulkProgress({ sent: sent + failed, total: emailRecipients.length });
      }
      const skipped = filteredRecords.length - emailRecipients.length;
      if (failed) {
        toast.error(`${sent} setup emails sent; ${failed} failed${skipped ? `; ${skipped} skipped (no linked profile)` : ''}.`);
      } else {
        toast.success(`${sent} setup emails sent${skipped ? `; ${skipped} skipped (no linked profile)` : ''}.`);
      }
    } finally {
      setBulkSending(false);
      setBulkProgress(null);
    }
  }

  function downloadExcel() {
    const csvCell = (value) => {
      const text = String(value ?? '');
      const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const rows = [
      ['Name', 'Email', 'Mobile', 'Role', 'Password Setup Status'],
      ...filteredRecords.map((person) => [person.name, person.email, person.mobile, person.role, person.status])
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `password-setup-${status.toLowerCase().replace(/\s+/g, '-')}${roleFilter ? `-${roleFilter}` : ''}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-label={status + ' people'} className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-600">Password setup status</p>
            <h2 className="mt-1 text-xl font-bold text-slate-950">{status} ({filteredRecords.length})</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <select aria-label="Filter by role" className="input h-10 min-w-40" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="">All roles</option>
              <option value="vendor">Vendor</option>
              <option value="freelancer">Freelancer</option>
              <option value="employee">Employee</option>
            </select>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={downloadExcel} className="btn-secondary"><Download className="h-4 w-4" />Download Excel</button>
              {canSendEmail && <button type="button" onClick={sendAllSetupEmails} disabled={bulkSending || Boolean(sendingInviteId) || !emailRecipients.length} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"><Mail className={`h-4 w-4 ${bulkSending ? 'animate-pulse' : ''}`} />{bulkSending ? `Sending ${bulkProgress?.sent || 0}/${bulkProgress?.total || emailRecipients.length}` : `Send email to all (${emailRecipients.length})`}</button>}
            </div>
          </div>
          {bulkSending && <p role="status" aria-live="polite" className="mb-3 text-xs font-medium text-indigo-700">Sending setup emails. Keep this window open until the send completes.</p>}
          {filteredRecords.length ? (
            <div className="space-y-2">
              {filteredRecords.map((person) => (
                <div key={person.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{person.name}</p>
                    <p className="truncate text-sm text-slate-500">{person.email}</p>
                    {person.mobile && <p className="truncate text-sm text-slate-500">Mobile: {person.mobile}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold capitalize text-slate-600">{person.role}</span>
                    {canSendEmail && <button type="button" onClick={() => onSendSetupEmail(person)} disabled={!person.profileId || sendingInviteId === person.id || bulkSending} className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"><Mail className={sendingInviteId === person.id ? 'h-3.5 w-3.5 animate-pulse' : 'h-3.5 w-3.5'} />{sendingInviteId === person.id ? 'Sending...' : 'Send email'}</button>}
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="py-12 text-center text-sm text-slate-500">No people match this role in this status.</p>}
        </div>
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-right">
          <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}

function LanguageCountLink({ module, language, count }) {
  if (!count) return <span className="text-slate-400">0</span>;
  return <Link to={`/${module}?language=${encodeURIComponent(language)}`} title={`View ${module} for ${language}`} className="inline-flex min-w-8 justify-center rounded-md bg-indigo-50 px-2 py-1 font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white">{count}</Link>;
}
