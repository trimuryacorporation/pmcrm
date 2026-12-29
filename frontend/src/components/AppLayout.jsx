import { Bell, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { navItems } from '../data/modules.js';
import { salesRoles, salesSections } from '../data/sales.js';
import { salesApi } from '../sales/api.js';
import { endpoints } from '../utils/api.js';

const permissionKeyForPath = { '/projects': 'projects', '/clients': 'clients', '/candidates': 'candidates', '/vendors': 'vendors', '/freelancers': 'freelancers', '/employees': 'employees', '/allocation': 'allocation', '/tasks': 'tasks', '/payments': 'payments' };

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(() => localStorage.getItem('trimurya_sidebar_open') !== 'false');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [salesMetadata, setSalesMetadata] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const canViewSales = salesRoles.includes(user?.role);
  const [salesPermissions, setSalesPermissions] = useState(null);
  useEffect(() => {
    if (!canViewSales) return;
    let current = true;
    salesApi('/metadata').then(data => { if (current) { setSalesPermissions(data.pages); setSalesMetadata(data); } }).catch(() => { if (current) { setSalesPermissions({}); setSalesMetadata(null); } });
    return () => { current = false; };
  }, [canViewSales, user?._id, pathname]);
  useEffect(()=>{
    const updateCategories=(event)=>{
      setSalesMetadata(current=>current?{...current,settings:{...(current.settings || {}),clientCategories:event.detail || []}}:current);
    };
    window.addEventListener('sales-client-categories-changed',updateCategories);
    return ()=>window.removeEventListener('sales-client-categories-changed',updateCategories);
  },[]);
  const salesAdministrationItems=(salesSections.find(group=>group.label==='Administration')?.items || [])
    .filter(({slug})=>salesPermissions?.[slug]?.view)
    .map(({slug,label,icon})=>({label,path:slug==='permissions'?'/access-control':`/sales/${slug}`,icon}));
  const linkedInCategories=[...new Set(['AI','Website Design','HR Recruiter','Other',...(salesMetadata?.settings?.clientCategories || [])])].filter(Boolean);
  const visibleSalesSections = salesSections
    .filter(group=>!['Administration','Lead Management'].includes(group.label))
    .map(group=>({
      ...group,
      items:group.items
        .map(item=>item.slug==='linkedin-outreach'?{...item,label:'LinkedIn Prospect'}:item)
        .filter(({slug})=>slug!== 'dashboard' && salesPermissions?.[slug]?.view)
    }))
    .filter(group=>group.items.length);


  function toggleDesktopSidebar() {
    setDesktopSidebarOpen((current) => {
      localStorage.setItem('trimurya_sidebar_open', String(!current));
      return !current;
    });
  }

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      endpoints.globalSearch(query)
        .then((data) => setSearchResults(data.items || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  async function loadNotifications() {
    try {
      const data = await endpoints.list('notifications', { limit: 20 });
      setNotifications(data.items || []);
    } catch {
      setNotifications([]);
    }
  }

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(timer);
  }, []);

  function chooseSearchResult(result) {
    setSearchQuery('');
    setSearchResults([]);
    setSearchOpen(false);
    navigate(result.path);
  }

  async function openNotification(notification) {
    if (!notification.isRead) {
      try {
        await endpoints.update('notifications', notification._id, { isRead: true });
        setNotifications((items) => items.map((item) => item._id === notification._id ? { ...item, isRead: true } : item));
      } catch {
        // The notification can still be opened even if its read state cannot be saved.
      }
    }
    setNotificationsOpen(false);
    if (notification.link) navigate(notification.link);
  }

  const unreadNotifications = notifications.filter((notification) => !notification.isRead).length;
  const navigationSections = navItems
    .filter((item) => {
      const permission = user?.accessPermissions?.[item.permissionKey || permissionKeyForPath[item.path]];
      const roleAllowed = !item.roles || item.roles.includes(user?.role);
      if (!roleAllowed && !permission?.view) return false;
      return user?.role === 'super_admin' || !permission || permission.view;
    })
    .reduce((sections, item) => {
      const section = item.section || 'Menu';
      if (!sections[section]) sections[section] = [];
      sections[section].push(item);
      return sections;
    }, {});
  if(salesAdministrationItems.length){
    const combined=[...(navigationSections.Administration || []),...salesAdministrationItems];
    navigationSections.Administration=[...new Map(combined.map(item=>[item.path,item])).values()];
  }

  const sidebar = (
    <aside className="relative flex h-full w-72 flex-col overflow-hidden border-r border-white/10 bg-gradient-to-b from-[#102451] via-[#0b1938] to-[#071226] text-white shadow-2xl">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="relative flex items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
        <div className="min-w-0 flex-1">
          <div className="rounded-xl border border-white/20 bg-white px-3 py-2.5 shadow-lg shadow-black/20"><BrandLogo linked/></div>
          <p className="mt-2 px-1 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Project Management Office</p>
        </div>
        <button className="hidden rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white lg:inline-flex" onClick={toggleDesktopSidebar} aria-label="Close sidebar" title="Close sidebar"><PanelLeftClose className="h-4 w-4" /></button>
      </div>
      <nav aria-label="Main navigation" className="sidebar-scrollbar relative min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4 pr-2">
        {Object.entries(navigationSections).filter(([section])=>section!=='Administration').map(([section, items]) => <div key={section} className="pb-4 pt-1 first:pt-0">
          <div className="mb-1.5 flex items-center justify-between px-3 pt-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">{section}</p>
            <span className="text-[10px] font-semibold tabular-nums text-slate-600">{items.length}</span>
          </div>
          <div className="space-y-1">{items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition duration-150 ${
                  isActive ? 'border-blue-300/20 bg-gradient-to-r from-blue-500/25 to-indigo-500/15 text-white shadow-md shadow-blue-950/20' : 'border-transparent text-slate-300 hover:border-white/5 hover:bg-white/[0.06] hover:text-white'
                }`
              }
            >
              {({ isActive }) => <>
                {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sky-300" />}
                <item.icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${isActive ? 'text-sky-200' : 'text-slate-400 group-hover:text-slate-200'}`} />
                <span className="truncate">{item.label}</span>
              </>}
            </NavLink>
          ))}</div>
        </div>)}
        {canViewSales && visibleSalesSections.length>0 && <div className="mt-1 border-t border-white/10 pb-4 pt-3">
          <div className="mb-2 flex items-center gap-2 px-3 pt-1">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,.7)]" />
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Sales CRM</p>
          </div>
          <div id="sales-navigation" className="space-y-3">
            {visibleSalesSections.map((group) => <div key={group.label}>
              <p className="px-3 pb-1.5 pt-2 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">{group.label}</p>
              <div className="space-y-1">{group.items.map(({ slug, label, icon: Icon }) => <div key={slug}>
                <NavLink to={slug==='permissions'?'/access-control':`/sales/${slug}`} onClick={() => setOpen(false)} className={({ isActive }) => `group relative flex items-start gap-2.5 rounded-xl border px-3 py-2 text-[13px] font-medium transition ${isActive ? 'border-blue-300/20 bg-gradient-to-r from-blue-500/25 to-indigo-500/15 text-white shadow-md shadow-blue-950/20' : 'border-transparent text-slate-300 hover:border-white/5 hover:bg-white/[0.06] hover:text-white'}`}>
                  {({ isActive }) => <>
                    {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sky-300" />}
                    <Icon className={`mt-0.5 h-[17px] w-[17px] shrink-0 ${isActive ? 'text-sky-200' : 'text-slate-400 group-hover:text-slate-200'}`} />
                    <span>{label}</span>
                  </>}
                </NavLink>
                {slug==='linkedin-outreach' && linkedInCategories.length>0 && <div className="ml-7 mt-1 space-y-1 border-l border-white/10 pl-2">
                  {linkedInCategories.map(category=>(
                    <NavLink
                      key={category}
                      to={`/sales/linkedin-outreach?clientCategory=${encodeURIComponent(category)}`}
                      onClick={()=>setOpen(false)}
                      className={({isActive})=>`block rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${isActive?'bg-sky-300/15 text-sky-100':'text-slate-400 hover:bg-white/[0.06] hover:text-white'}`}
                    >
                      {category}
                    </NavLink>
                  ))}
                </div>}
              </div>)}</div>
            </div>)}
          </div>
        </div>}
        {navigationSections.Administration?.length>0&&<div className="border-t border-white/10 pb-3 pt-3">
          <p className="px-3 pb-1.5 pt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Administration</p>
          <div className="space-y-1">{navigationSections.Administration.map(item=><NavLink key={item.path} to={item.path} onClick={()=>setOpen(false)} className={({isActive})=>`group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition ${isActive?'border-blue-300/20 bg-gradient-to-r from-blue-500/25 to-indigo-500/15 text-white shadow-md shadow-blue-950/20':'border-transparent text-slate-300 hover:border-white/5 hover:bg-white/[0.06] hover:text-white'}`}>{({isActive})=><>{isActive&&<span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sky-300"/>}<item.icon className={`h-[18px] w-[18px] ${isActive?'text-sky-200':'text-slate-400 group-hover:text-slate-200'}`}/>{item.label}</>}</NavLink>)}</div>
        </div>}
      </nav>
      <div className="relative border-t border-white/10 bg-black/10 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.04] p-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-700 text-sm font-black text-white shadow-md shadow-blue-950/30">{(user?.name || 'U').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold text-white">{user?.name || 'User'}</span>
            <span className="mt-0.5 block truncate text-[10px] font-medium capitalize text-slate-400">{user?.role?.replace('_', ' ') || 'Team member'}</span>
          </span>
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 ring-4 ring-emerald-400/10" title="Signed in" />
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <div className={`fixed inset-y-0 left-0 z-40 hidden transition-transform duration-300 lg:block ${desktopSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/50" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="relative h-full">
            {sidebar}
            <button className="absolute right-4 top-4 rounded-lg bg-white/10 p-2 text-white" onClick={() => setOpen(false)} aria-label="Close sidebar">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
      <main className={`transition-[padding] duration-300 ${desktopSidebarOpen ? 'lg:pl-72' : 'lg:pl-0'}`}>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button className="rounded-lg border border-slate-200 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <button className="hidden rounded-lg border border-slate-200 p-2 lg:inline-flex" onClick={toggleDesktopSidebar} aria-label={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'} title={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'}>
              {desktopSidebarOpen ? <PanelLeftClose className="h-5 w-5 text-slate-600" /> : <PanelLeftOpen className="h-5 w-5 text-slate-600" />}
            </button>
            <div className="relative hidden min-w-0 flex-1 md:block">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
              <Search className="h-4 w-4 text-slate-400" />
                <input className="w-full bg-transparent text-sm outline-none" value={searchQuery} onFocus={() => setSearchOpen(true)} onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)} onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }} onKeyDown={(event) => { if (event.key === 'Enter' && searchResults[0]) chooseSearchResult(searchResults[0]); if (event.key === 'Escape') setSearchOpen(false); }} placeholder="Search projects, people, payments, invoices..." />
                {searching && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />}
              </div>
              {searchOpen && searchQuery.trim().length >= 2 && <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(28rem,calc(100vh-6rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                {searchResults.length ? <><p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Search results</p>{searchResults.map((result) => <button key={`${result.type}-${result.id}`} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSearchResult(result)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-indigo-50"><span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">{result.type}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{result.title}</span><span className="block truncate text-xs text-slate-500">{result.subtitle || 'Open record'}</span></span></button>)}</> : !searching && <p className="px-3 py-5 text-center text-sm text-slate-500">No records found for “{searchQuery}”.</p>}
              </div>}
            </div>
            <div className="relative">
              <button className="relative rounded-lg border border-slate-200 p-2 hover:bg-slate-50" onClick={() => { setNotificationsOpen((current) => !current); loadNotifications(); }} aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`} aria-expanded={notificationsOpen}>
                <Bell className="h-5 w-5 text-slate-600" />
                {unreadNotifications > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
              </button>
              {notificationsOpen && <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-bold text-slate-900">Notifications</h2><span className="text-xs text-slate-500">{unreadNotifications ? `${unreadNotifications} unread` : 'All caught up'}</span></div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length ? notifications.map((notification) => <button key={notification._id} type="button" onClick={() => openNotification(notification)} className={`block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-indigo-50 ${notification.isRead ? 'bg-white' : 'bg-indigo-50/60'}`}>
                    <span className="block text-sm font-semibold text-slate-800">{notification.title}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-slate-600">{notification.message || 'Open notification'}</span>
                    <span className="mt-1 block text-[11px] text-slate-400">{notification.createdAt ? new Date(notification.createdAt).toLocaleString('en-IN') : ''}</span>
                  </button>) : <p className="px-4 py-8 text-center text-sm text-slate-500">No notifications yet.</p>}
                </div>
              </div>}
            </div>
            <button onClick={() => navigate('/profile')} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
              <UserRound className="h-4 w-4 text-indigo-600" />
              <span className="hidden text-sm font-semibold sm:inline">{user?.name}</span>
            </button>
            <button onClick={logout} className="rounded-lg border border-slate-200 p-2" aria-label="Logout">
              <LogOut className="h-5 w-5 text-slate-600" />
            </button>
          </div>
        </header>
        <section className="p-4 sm:p-6">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
