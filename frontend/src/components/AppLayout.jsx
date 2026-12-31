import { Bell, ChartColumn, ChevronDown, LogOut, Menu, MessagesSquare, PanelLeftClose, PanelLeftOpen, Search, UserRound, X } from 'lucide-react';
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
  const [collapsedSections, setCollapsedSections] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [salesMetadata, setSalesMetadata] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const canViewSales = salesRoles.includes(user?.role);
  const canViewOutreachDashboard = canViewSales && (user?.role === 'super_admin' || (user?.accessPermissions?.get ? user.accessPermissions.get('outreach-dashboard')?.view : user?.accessPermissions?.['outreach-dashboard']?.view) === true);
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
        .filter(({slug})=>!['dashboard','analytics'].includes(slug) && salesPermissions?.[slug]?.view)
    }))
    .filter(group=>group.items.length);
  if (canViewOutreachDashboard) {
    const outreachItem = { slug: 'outreach-dashboard', label: 'Outreach Dashboard', icon: MessagesSquare };
    const outreachSection = visibleSalesSections.find((group) => group.label === 'Outreach & Communication');
    if (outreachSection) {
      outreachSection.items.unshift(outreachItem);
    } else {
      const sectionTemplate = salesSections.find((group) => group.label === 'Outreach & Communication');
      if (sectionTemplate) visibleSalesSections.push({ ...sectionTemplate, items: [outreachItem] });
    }
  }


  function toggleDesktopSidebar() {
    setDesktopSidebarOpen((current) => {
      localStorage.setItem('trimurya_sidebar_open', String(!current));
      return !current;
    });
  }

  function toggleSidebarSection(section) {
    setCollapsedSections((current) => ({ ...current, [section]: !current[section] }));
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
  if (salesPermissions?.dashboard?.view) {
    navigationSections.Workspace = [
      ...(navigationSections.Workspace || []),
      { label: 'Sales Dashboard', path: '/sales/dashboard', icon: ChartColumn }
    ];
  }
  if(salesAdministrationItems.length){
    const combined=[...(navigationSections.Administration || []),...salesAdministrationItems];
    navigationSections.Administration=[...new Map(combined.map(item=>[item.path,item])).values()];
  }
  const sidebarSectionKeys = [
    ...Object.keys(navigationSections).filter((section) => section !== 'Workspace'),
    ...(canViewSales ? visibleSalesSections.map((group) => `sales:${group.label}`) : [])
  ];
  const allSectionsCollapsed = sidebarSectionKeys.length > 0 && sidebarSectionKeys.every((section) => collapsedSections[section]);

  function toggleAllSidebarSections() {
    const shouldCollapse = !allSectionsCollapsed;
    setCollapsedSections(Object.fromEntries(sidebarSectionKeys.map((section) => [section, shouldCollapse])));
  }

  const sidebar = (
    <aside className="relative flex h-full w-72 flex-col overflow-hidden border-r border-white/10 bg-gradient-to-b from-[#102451] via-[#0b1938] to-[#071226] text-white shadow-2xl">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="relative flex items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
        <div className="min-w-0 flex-1">
          <div className="rounded-md border border-white/20 bg-white px-3 py-2.5 shadow-lg shadow-black/20"><BrandLogo linked/></div>
        </div>
        <button className="hidden rounded-md border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white lg:inline-flex" onClick={toggleDesktopSidebar} aria-label="Close sidebar" title="Close sidebar"><PanelLeftClose className="h-4 w-4" /></button>
      </div>
      <nav aria-label="Main navigation" className="sidebar-scrollbar relative min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4 pr-2">
        <div className="flex justify-end pb-1">
          <button type="button" onClick={toggleAllSidebarSections} aria-label={allSectionsCollapsed ? 'Expand all sidebar sections' : 'Collapse all sidebar sections'} className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-semibold text-slate-400 transition hover:bg-white/[0.06] hover:text-white">
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${allSectionsCollapsed ? 'rotate-180' : ''}`} />
            {allSectionsCollapsed ? 'Expand all' : 'Collapse all'}
          </button>
        </div>
        {Object.entries(navigationSections).filter(([section])=>section!=='Administration').map(([section, items]) => <div key={section} className={section === 'Workspace' ? 'pb-2' : 'pb-4 pt-1 first:pt-0'}>
          {section !== 'Workspace' && <button type="button" onClick={() => toggleSidebarSection(section)} aria-expanded={!collapsedSections[section]} aria-controls={`sidebar-section-${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="mb-1.5 flex w-full items-center justify-between rounded px-3 pt-2 text-left hover:text-slate-200">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">{section}</span>
            <span className="flex items-center gap-2"><span className="text-[10px] font-semibold tabular-nums text-slate-600">{items.length}</span><ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${collapsedSections[section] ? '-rotate-90' : ''}`} /></span>
          </button>}
          <div id={`sidebar-section-${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} hidden={section !== 'Workspace' && collapsedSections[section]} className="space-y-1">{items.map((item) => {
            const key = `${item.href || item.path}${item.search || ''}`;
            const matchesLocation = (isActive) => item.search
                  ? pathname === item.path && new URLSearchParams(search).get('projectType') === new URLSearchParams(item.activeSearch || item.search).get('projectType')
                  : isActive && !(item.path === '/projects' && search);
            const className = (isActive) => `group relative flex items-center gap-3 overflow-hidden rounded-md border px-3 py-2.5 text-[13px] font-semibold transition duration-150 ${
              matchesLocation(isActive) ? 'border-blue-300/20 bg-gradient-to-r from-blue-500/25 to-indigo-500/15 text-white shadow-md shadow-blue-950/20' : 'border-transparent text-slate-300 hover:border-white/5 hover:bg-white/[0.06] hover:text-white'
            }`;
            const content = (isActive) => <>
                {matchesLocation(isActive) && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sky-300" />}
                <item.icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${matchesLocation(isActive) ? 'text-sky-200' : 'text-slate-400 group-hover:text-slate-200'}`} />
                <span className="truncate">{item.label}</span>
              </>;
            return item.href ? (
              <a key={key} href={item.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={className(false)}>{content(false)}</a>
            ) : (
              <NavLink
                key={key}
                to={`${item.path}${item.search || ''}`}
                onClick={() => setOpen(false)}
                className={({ isActive }) => className(isActive)}
              >
                {({ isActive }) => content(isActive)}
              </NavLink>
            );
          })}</div>
        </div>)}
        {canViewSales && visibleSalesSections.length>0 && <div className="pb-4 pt-1">
          <div id="sales-navigation" className="space-y-3">
            {visibleSalesSections.map((group) => <div key={group.label}>
              <button type="button" onClick={() => toggleSidebarSection(`sales:${group.label}`)} aria-expanded={!collapsedSections[`sales:${group.label}`]} aria-controls={`sales-section-${group.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="flex w-full items-center justify-between rounded px-3 pb-1.5 pt-2 text-left text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400 hover:text-slate-200">
                {group.label}<ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${collapsedSections[`sales:${group.label}`] ? '-rotate-90' : ''}`} />
              </button>
              <div id={`sales-section-${group.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} hidden={collapsedSections[`sales:${group.label}`]} className="space-y-1">{group.items.map(({ slug, label, icon: Icon }) => <div key={slug}>
                <NavLink to={slug==='permissions'?'/access-control':`/sales/${slug}`} onClick={() => setOpen(false)} className={({ isActive }) => `group relative flex items-start gap-2.5 rounded-md border px-3 py-2 text-[13px] font-medium transition ${isActive ? 'border-blue-300/20 bg-gradient-to-r from-blue-500/25 to-indigo-500/15 text-white shadow-md shadow-blue-950/20' : 'border-transparent text-slate-300 hover:border-white/5 hover:bg-white/[0.06] hover:text-white'}`}>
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
                      className={({isActive})=>`block rounded-md px-2.5 py-1.5 text-xs font-medium transition ${isActive?'bg-sky-300/15 text-sky-100':'text-slate-400 hover:bg-white/[0.06] hover:text-white'}`}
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
          <button type="button" onClick={() => toggleSidebarSection('Administration')} aria-expanded={!collapsedSections.Administration} aria-controls="administration-navigation" className="flex w-full items-center justify-between rounded px-3 pb-1.5 pt-1 text-left hover:text-slate-200">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Administration</span>
            <span className="flex items-center gap-2"><span className="text-[10px] font-semibold tabular-nums text-slate-600">{navigationSections.Administration.length}</span><ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${collapsedSections.Administration ? '-rotate-90' : ''}`} /></span>
          </button>
          <div id="administration-navigation" hidden={collapsedSections.Administration} className="space-y-1">{navigationSections.Administration.map(item=><NavLink key={item.path} to={item.path} onClick={()=>setOpen(false)} className={({isActive})=>`group relative flex items-center gap-3 rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${isActive?'border-blue-300/20 bg-gradient-to-r from-blue-500/25 to-indigo-500/15 text-white shadow-md shadow-blue-950/20':'border-transparent text-slate-300 hover:border-white/5 hover:bg-white/[0.06] hover:text-white'}`}>{({isActive})=><>{isActive&&<span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sky-300"/>}<item.icon className={`h-[18px] w-[18px] ${isActive?'text-sky-200':'text-slate-400 group-hover:text-slate-200'}`}/>{item.label}</>}</NavLink>)}</div>
        </div>}
      </nav>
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
            <button className="absolute right-4 top-4 rounded-md bg-white/10 p-2 text-white" onClick={() => setOpen(false)} aria-label="Close sidebar">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
      <main className={`transition-[padding] duration-300 ${desktopSidebarOpen ? 'lg:pl-72' : 'lg:pl-0'}`}>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button className="rounded-md border border-slate-200 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <button className="hidden rounded-md border border-slate-200 p-2 lg:inline-flex" onClick={toggleDesktopSidebar} aria-label={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'} title={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'}>
              {desktopSidebarOpen ? <PanelLeftClose className="h-5 w-5 text-slate-600" /> : <PanelLeftOpen className="h-5 w-5 text-slate-600" />}
            </button>
            <div className="relative hidden min-w-0 flex-1 md:block">
              <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
              <Search className="h-4 w-4 text-slate-400" />
                <input className="w-full bg-transparent text-sm outline-none" value={searchQuery} onFocus={() => setSearchOpen(true)} onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)} onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }} onKeyDown={(event) => { if (event.key === 'Enter' && searchResults[0]) chooseSearchResult(searchResults[0]); if (event.key === 'Escape') setSearchOpen(false); }} placeholder="Search projects, people, payments, invoices..." />
                {searching && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />}
              </div>
              {searchOpen && searchQuery.trim().length >= 2 && <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(28rem,calc(100vh-6rem))] overflow-y-auto rounded-md border border-slate-200 bg-white p-2 shadow-xl">
                {searchResults.length ? <><p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Search results</p>{searchResults.map((result) => <button key={`${result.type}-${result.id}`} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSearchResult(result)} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-indigo-50"><span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">{result.type}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{result.title}</span><span className="block truncate text-xs text-slate-500">{result.subtitle || 'Open record'}</span></span></button>)}</> : !searching && <p className="px-3 py-5 text-center text-sm text-slate-500">No records found for “{searchQuery}”.</p>}
              </div>}
            </div>
            <div className="relative">
              <button className="relative rounded-md border border-slate-200 p-2 hover:bg-slate-50" onClick={() => { setNotificationsOpen((current) => !current); loadNotifications(); }} aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`} aria-expanded={notificationsOpen}>
                <Bell className="h-5 w-5 text-slate-600" />
                {unreadNotifications > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
              </button>
              {notificationsOpen && <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl">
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
            <button onClick={() => navigate('/profile')} className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2">
              <UserRound className="h-4 w-4 text-indigo-600" />
              <span className="hidden text-sm font-semibold sm:inline">{user?.name}</span>
            </button>
            <button onClick={logout} className="rounded-md border border-slate-200 p-2" aria-label="Logout">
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
