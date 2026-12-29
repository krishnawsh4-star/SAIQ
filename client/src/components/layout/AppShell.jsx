import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, DEMO_CREDENTIALS } from '../../context/AuthContext';
import {
  LayoutDashboard,
  CalendarCheck,
  BarChart3,
  QrCode,
  Calculator,
  Compass,
  FileText,
  FolderOpen,
  MessageSquare,
  GraduationCap,
  Users,
  Settings,
  Shield,
  Clock,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  HelpCircle,
  Layers,
  ArrowRightLeft,
  Terminal,
} from 'lucide-react';
import Badge from '../common/Badge';

export const AppShell = ({ children }) => {
  const { user, profile, logout, quickLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickSwitchOpen, setQuickSwitchOpen] = useState(false);

  const role = user?.role || 'student';

  const NAV_CONFIG = {
    student: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/attendance/my', label: 'My Attendance', icon: CalendarCheck },
      { to: '/analytics/subjects', label: 'Subject Analytics', icon: BarChart3 },
      { to: '/simulator/what-if', label: 'What-If Simulator', icon: Calculator },
      { to: '/recovery/missed-classes', label: 'Absence Recovery', icon: Compass },
      { to: '/academics/scores', label: 'Score & CGPA Tracker', icon: GraduationCap },
      { to: '/leaves', label: 'Leave Applications', icon: FileText },
      { to: '/resources', label: 'Notes & Resources', icon: FolderOpen },
      { to: '/feedback', label: 'Feedback & Complaints', icon: MessageSquare },
    ],
    teacher: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/attendance/mark', label: 'Mark Attendance (QR)', icon: QrCode },
      { to: '/analytics/class', label: 'Attendance Analytics', icon: BarChart3 },
      { to: '/leaves', label: 'Leave Requests', icon: FileText },
      { to: '/resources', label: 'Upload Notes & Resources', icon: FolderOpen },
      { to: '/coordinator/availability', label: 'Teacher Availability', icon: Clock },
      { to: '/feedback', label: 'Student Grievances', icon: MessageSquare },
    ],
    parent: [
      { to: '/dashboard', label: 'Ward Dashboard', icon: LayoutDashboard },
      { to: '/parent/child-attendance', label: "Child's Daily Attendance", icon: CalendarCheck },
      { to: '/analytics/subjects', label: 'Subject-Wise Reports', icon: BarChart3 },
      { to: '/parent/alerts', label: 'Attendance Alerts & SMS', icon: AlertCircle },
      { to: '/leaves', label: 'Leave Information', icon: FileText },
      { to: '/academics/scores', label: 'Academic Performance', icon: GraduationCap },
      { to: '/parent/contact', label: 'Contact College', icon: HelpCircle },
    ],
    admin: [
      { to: '/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
      { to: '/admin/records', label: 'Attendance Records & Audit', icon: Shield },
      { to: '/admin/users', label: 'User & Role Management', icon: Users },
      { to: '/leaves', label: 'Institution Leave Log', icon: FileText },
      { to: '/resources', label: 'Academic Resources', icon: FolderOpen },
      { to: '/feedback', label: 'Feedback & Complaints', icon: MessageSquare },
      { to: '/coordinator/availability', label: 'Teacher Roster & Substitutes', icon: Clock },
      { to: '/admin/settings', label: 'System Settings & Policies', icon: Settings },
    ],
    coordinator: [
      { to: '/dashboard', label: 'Academic Dashboard', icon: LayoutDashboard },
      { to: '/coordinator/availability', label: 'Teacher Availability & Substitutes', icon: Clock },
      { to: '/coordinator/schedule', label: 'Timetable & Vacancies', icon: Layers },
      { to: '/admin/records', label: 'Attendance Overview', icon: CalendarCheck },
      { to: '/resources', label: 'Curriculum Resources', icon: FolderOpen },
    ],
  };

  const currentNav = NAV_CONFIG[role] || NAV_CONFIG.student;

  const handleQuickSwitch = async (key) => {
    try {
      await quickLogin(key);
      setQuickSwitchOpen(false);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] flex flex-col text-[#252A26] selection:bg-[#496653]/15 selection:text-[#252A26]">
      {/* Top Banner: Compact Developer / Hackathon Utility Toolbar */}
      <div className="bg-[#1F2420] text-[#DDE1D8] text-[11px] px-4 py-1.5 flex items-center justify-between border-b border-[#2C332E]">
        <div className="flex items-center space-x-2">
          <span className="flex items-center space-x-1 font-mono uppercase tracking-wider text-[#8B967A]">
            <Terminal className="w-3 h-3" />
            <span>DEV / EVAL TOOLBAR</span>
          </span>
          <span className="hidden sm:inline text-[#4A544D]">&bull;</span>
          <span className="hidden sm:inline text-[#9DA39B]">
            Quick Role Switcher:
          </span>
          <div className="hidden md:flex items-center space-x-1 ml-1">
            {Object.entries(DEMO_CREDENTIALS).map(([k, v]) => (
              <button
                key={k}
                onClick={() => handleQuickSwitch(k)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium font-mono uppercase tracking-tight transition-colors ${
                  user?.email === v.email
                    ? 'bg-[#496653] text-[#FFFFFF] font-bold'
                    : 'bg-[#2B322D] text-[#C2C9BE] hover:bg-[#38413B]'
                }`}
              >
                {k.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setQuickSwitchOpen(!quickSwitchOpen)}
            className="md:hidden flex items-center space-x-1 text-[11px] text-[#DDE1D8] hover:text-white"
          >
            <ArrowRightLeft className="w-3 h-3" />
            <span>Switch Role</span>
          </button>
          <span className="text-[10px] text-[#8B967A] uppercase tracking-wider font-mono px-1.5 py-0.5 bg-[#2B322D] rounded">
            ACTIVE ROLE: {role}
          </span>
        </div>
      </div>

      {/* Mobile Role Switcher Drawer Dropdown */}
      {quickSwitchOpen && (
        <div className="md:hidden bg-[#1F2420] p-3 text-xs border-b border-[#2C332E] grid grid-cols-2 gap-2">
          {Object.entries(DEMO_CREDENTIALS).map(([k, v]) => (
            <button
              key={k}
              onClick={() => handleQuickSwitch(k)}
              className={`p-2 rounded text-left transition-colors ${
                user?.email === v.email
                  ? 'bg-[#496653] text-[#FFFFFF] font-semibold'
                  : 'bg-[#2B322D] text-[#DDE1D8] hover:bg-[#38413B]'
              }`}
            >
              <div className="font-bold text-[10px] uppercase text-[#8B967A]">{v.role}</div>
              <div className="truncate">{v.name}</div>
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar — Modern Academic White with Forest Green Active States */}
        <aside
          className={`hidden md:flex flex-col bg-[#FFFFFF] border-r border-[#DDE1D8] transition-all duration-300 ${
            sidebarCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          {/* Brand Heading */}
          <div className="p-5 border-b border-[#DDE1D8] flex items-center justify-between">
            {!sidebarCollapsed ? (
              <div>
                <h1 className="font-serif text-2xl font-bold tracking-tight text-[#252A26] flex items-center space-x-1">
                  <span>SAIQ</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#496653] inline-block ml-1" />
                </h1>
                <p className="text-[11px] text-[#747B73] mt-0.5 tracking-wider uppercase font-semibold">
                  Smart Attendance IQ
                </p>
              </div>
            ) : (
              <div className="mx-auto">
                <span className="font-serif text-2xl font-bold text-[#252A26]">S</span>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="text-[#747B73] hover:text-[#252A26] p-1 rounded hover:bg-[#EEF0EA] transition-colors"
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* User Snapshot Card */}
          {!sidebarCollapsed && (
            <div className="p-3.5 mx-3 my-3 bg-[#EEF0EA] border border-[#DDE1D8] rounded-md">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-full bg-[#496653] text-[#FFFFFF] font-sans flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#252A26] truncate">{user?.name}</p>
                  <p className="text-[11px] text-[#747B73] capitalize truncate">{role}</p>
                </div>
              </div>
              {profile?.rollNumber && (
                <div className="mt-2 pt-2 border-t border-[#DDE1D8] flex justify-between text-[11px] text-[#747B73]">
                  <span>Roll No:</span>
                  <span className="font-mono font-medium text-[#252A26]">{profile.rollNumber}</span>
                </div>
              )}
              {profile?.facultyId && (
                <div className="mt-2 pt-2 border-t border-[#DDE1D8] flex justify-between text-[11px] text-[#747B73]">
                  <span>Faculty ID:</span>
                  <span className="font-mono font-medium text-[#252A26]">{profile.facultyId}</span>
                </div>
              )}
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
            {currentNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-2.5 rounded text-xs transition-all duration-150 ${
                      isActive
                        ? 'bg-[#EEF3EE] text-[#496653] font-semibold border-l-2 border-[#496653] shadow-sm'
                        : 'text-[#747B73] hover:text-[#252A26] hover:bg-[#EEF0EA]'
                    } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
                  }
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>

          {/* Logout Footer */}
          <div className="p-3 border-t border-[#DDE1D8]">
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className={`w-full flex items-center space-x-2 px-3 py-2 rounded text-xs text-[#747B73] hover:text-[#A43E32] hover:bg-[#F8ECEB] transition-colors ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Main Workspace Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Mobile Header */}
          <header className="md:hidden bg-[#FFFFFF] border-b border-[#DDE1D8] px-4 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="text-[#252A26] p-1 rounded hover:bg-[#EEF0EA]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="font-serif text-xl font-bold text-[#252A26]">SAIQ</h1>
            </div>

            <div className="flex items-center space-x-2">
              <Badge variant="neutral" size="sm">
                {role}
              </Badge>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="text-[#747B73] hover:text-[#A43E32] p-1"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main Page Canvas */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#F7F8F5]">
            <div className="max-w-7xl mx-auto space-y-6">{children}</div>
          </main>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-[#1F2420]/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="fixed inset-y-0 left-0 w-72 bg-[#FFFFFF] border-r border-[#DDE1D8] p-5 flex flex-col z-10 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE1D8] mb-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#252A26]">SAIQ</h2>
                <p className="text-[11px] text-[#747B73]">Smart Attendance IQ</p>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded text-[#747B73] hover:text-[#252A26]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-[#EEF0EA] rounded border border-[#DDE1D8] mb-4">
              <p className="text-xs font-bold text-[#252A26]">{user?.name}</p>
              <p className="text-[11px] text-[#747B73] capitalize">{role}</p>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {currentNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-[#EEF3EE] text-[#496653] font-semibold border-l-2 border-[#496653]'
                          : 'text-[#747B73] hover:text-[#252A26] hover:bg-[#EEF0EA]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-[#DDE1D8]">
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 rounded text-xs text-[#A43E32] hover:bg-[#F8ECEB]"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppShell;
