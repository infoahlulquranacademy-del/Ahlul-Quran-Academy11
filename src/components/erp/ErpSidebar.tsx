import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart2,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  DollarSign,
  FileBarChart,
  FileText,
  Filter,
  Gamepad2,
  Heart,
  Home,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  MessageSquare,
  Settings,
  Shield,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { tr } from '../../lib/i18n.ts';
import type { ErpPage, LanguageCode, UserRole } from '../../types.ts';

export interface NavGroup {
  id: string;
  label: string;
  items: Array<{
    id: ErpPage;
    labelKey: string;
    ownerOnly?: boolean;
    icon: React.ReactNode;
    badge?: number;
  }>;
}

interface ErpSidebarProps {
  role: UserRole;
  activePage: ErpPage;
  academyName: string;
  logoUrl: string;
  language: LanguageCode;
  liveConnected: boolean;
  lastSynced: string;
  alertCount: number;
  pendingReportCount: number;
  onSelectPage: (page: ErpPage) => void;
  onGoHome: () => void;
  onOpenQuiz?: () => void;
  onOpenGames?: () => void;
  onOpenLetters?: () => void;
  onChangeOwnPassword: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const iconCls = 'h-[16px] w-[16px] shrink-0';

export const ErpSidebar: React.FC<ErpSidebarProps> = ({
  role,
  activePage,
  academyName,
  logoUrl,
  language,
  liveConnected,
  lastSynced,
  alertCount,
  pendingReportCount,
  onSelectPage,
  onGoHome,
  onOpenQuiz,
  onOpenGames,
  onOpenLetters,
  onChangeOwnPassword,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const isOwner = role === 'owner';

  const groups: NavGroup[] = [
    {
      id: 'core',
      label: 'Overview',
      items: [{ id: 'dash', labelKey: 'dashboard', ownerOnly: true, icon: <LayoutDashboard className={iconCls} /> }],
    },
    {
      id: 'academy',
      label: 'Academy Management',
      items: [
        { id: 'stu', labelKey: 'students', icon: <Users className={iconCls} /> },
        { id: 'regusers', labelKey: 'registeredUsers', ownerOnly: true, icon: <UserCheck className={iconCls} /> },
        { id: 'tch', labelKey: 'teachers', ownerOnly: true, icon: <UserCheck className={iconCls} /> },
        { id: 'lead', labelKey: 'admissions', ownerOnly: true, icon: <Filter className={iconCls} /> },
        { id: 'tt', labelKey: 'timetable', icon: <Calendar className={iconCls} /> },
      ],
    },
    {
      id: 'academic',
      label: 'Academic Management',
      items: [
        { id: 'crs', labelKey: 'courses', icon: <BookOpen className={iconCls} /> },
        { id: 'qprog', labelKey: 'quranProgress', icon: <Sparkles className={iconCls} /> },
        { id: 'taj', labelKey: 'tajweed', icon: <Award className={iconCls} /> },
        { id: 'hifz', labelKey: 'hifz', icon: <ClipboardCheck className={iconCls} /> },
        { id: 'quizhub', labelKey: 'quizzesGames', icon: <Gamepad2 className={iconCls} /> },
      ],
    },
    {
      id: 'ops',
      label: 'Daily Operations',
      items: [
        { id: 'att', labelKey: 'attendance', icon: <Check className={iconCls} /> },
        { id: 'lsn', labelKey: 'lessons', icon: <FileText className={iconCls} /> },
        { id: 'fb', labelKey: 'feedback', icon: <Heart className={iconCls} /> },
        { id: 'cmsg', labelKey: 'contactMessages', ownerOnly: true, icon: <Mail className={iconCls} /> },
        { id: 'comm', labelKey: 'communication', icon: <MessageSquare className={iconCls} /> },
      ],
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      items: [
        {
          id: 'rep',
          labelKey: 'monthlyReports',
          icon: <FileBarChart className={iconCls} />,
          badge: pendingReportCount > 0 ? pendingReportCount : undefined,
        },
        { id: 'attrep', labelKey: 'attendanceReports', icon: <BarChart2 className={iconCls} /> },
        {
          id: 'alerts',
          labelKey: 'smartAlerts',
          icon: <AlertTriangle className={iconCls} />,
          badge: alertCount > 0 ? alertCount : undefined,
        },
        { id: 'finrep', labelKey: 'financialReports', ownerOnly: true, icon: <BarChart2 className={iconCls} /> },
      ],
    },
    {
      id: 'finance',
      label: 'Finance',
      items: [
        { id: 'fee', labelKey: 'fees', ownerOnly: true, icon: <CreditCard className={iconCls} /> },
        { id: 'pay', labelKey: 'payroll', ownerOnly: true, icon: <DollarSign className={iconCls} /> },
      ],
    },
    {
      id: 'system',
      label: 'System',
      items: [
        { id: 'cms', labelKey: 'websiteCms', ownerOnly: true, icon: <LayoutTemplate className={iconCls} /> },
        { id: 'portals', labelKey: 'portals', ownerOnly: true, icon: <Shield className={iconCls} /> },
        { id: 'acc', labelKey: 'accounts', ownerOnly: true, icon: <KeyRound className={iconCls} /> },
        { id: 'set', labelKey: 'settings', ownerOnly: true, icon: <Settings className={iconCls} /> },
      ],
    },
  ];

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    core: true,
    academy: true,
    academic: true,
    ops: true,
    reports: true,
    finance: true,
    system: false,
  });

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center gap-3 border-b border-[#e4e8f0] px-2 pb-4">
        <img
          src={logoUrl}
          alt={academyName}
          referrerPolicy="no-referrer"
          className="h-11 w-11 shrink-0 rounded-full border-2 border-[#d4a437] object-cover"
        />
        <div className="min-w-0">
          <b className="font-display block text-[18px] leading-tight text-[#0b1b3d] truncate">
            {academyName}
          </b>
          <span className="text-[10px] font-semibold tracking-wider text-[#9a6b00] uppercase">
            {isOwner ? 'Admin ERP' : 'Teacher Portal'}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onGoHome();
          onCloseMobile();
        }}
        className="mb-1 flex cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-sm font-medium text-[#44557f] transition hover:bg-[#f1f4fb]"
      >
        <Home className={iconCls} />
        <span>{tr(language, 'home')}</span>
      </button>

      {(onOpenQuiz || onOpenGames || onOpenLetters) && (
        <div className="mb-2 grid grid-cols-3 gap-1 px-1">
          {onOpenQuiz && (
            <button
              type="button"
              onClick={() => {
                onOpenQuiz();
                onCloseMobile();
              }}
              className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-[#fdfbf7] px-2 py-1.5 text-[11px] font-bold text-[#0b1b3d] transition hover:border-[#d4a437]"
            >
              Quizzes
            </button>
          )}
          {onOpenGames && (
            <button
              type="button"
              onClick={() => {
                onOpenGames();
                onCloseMobile();
              }}
              className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-[#fdfbf7] px-2 py-1.5 text-[11px] font-bold text-[#0b1b3d] transition hover:border-[#d4a437]"
            >
              Games
            </button>
          )}
          {onOpenLetters && (
            <button
              type="button"
              onClick={() => {
                onOpenLetters();
                onCloseMobile();
              }}
              className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-[#fdfbf7] px-2 py-1.5 text-[11px] font-bold text-[#0b1b3d] transition hover:border-[#d4a437]"
            >
              Letters
            </button>
          )}
        </div>
      )}

      <div className="flex-1 space-y-2 overflow-y-auto pr-1">
        {groups.map((grp) => {
          const items = grp.items.filter((i) => (isOwner ? true : !i.ownerOnly));
          if (items.length === 0) return null;
          const isOpen = openGroups[grp.id] !== false || items.some((i) => i.id === activePage);
          return (
            <div key={grp.id}>
              {grp.id !== 'core' && (
                <button
                  type="button"
                  onClick={() => toggleGroup(grp.id)}
                  className="flex w-full cursor-pointer items-center justify-between px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#5b6b8f] uppercase hover:text-[#0b1b3d]"
                >
                  <span>{grp.label}</span>
                  {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </button>
              )}
              {isOpen && (
                <div className="mt-0.5 space-y-0.5">
                  {items.map((item) => {
                    const active = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectPage(item.id);
                          onCloseMobile();
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium transition ${
                          active
                            ? 'border border-[#f1dc9b] bg-[#fff6dc] text-[#9a6b00] font-semibold'
                            : 'text-[#44557f] hover:bg-[#f1f4fb]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          {item.icon}
                          <span className="truncate">{tr(language, item.labelKey)}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span className="rounded-full bg-[#d04a3f]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#d04a3f] tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 space-y-1 border-t border-[#e4e8f0] pt-3">
        {!isOwner && (
          <button
            type="button"
            onClick={() => {
              onChangeOwnPassword();
              onCloseMobile();
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs font-medium text-[#44557f] hover:bg-[#f1f4fb]"
          >
            <KeyRound className={iconCls} />
            Change password
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs font-medium text-[#44557f] hover:bg-[#f1f4fb]"
        >
          <LogOut className={iconCls} />
          {tr(language, 'logout')}
        </button>
        <div className="flex items-center gap-2 px-3 pt-2 text-[11px] font-semibold text-[#16905f]">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              liveConnected ? 'bg-[#35d08a]' : 'bg-[#c98a10]'
            }`}
          />
          <span className="truncate">
            {liveConnected ? `Live · synced ${lastSynced || ''}` : 'Connecting…'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-screen sticky top-0 border-r border-[#e4e8f0] bg-white px-3 py-4 md:block no-print">
        {navContent}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden no-print">
          <div className="w-[270px] bg-white p-4 shadow-2xl border-r border-[#e4e8f0]">
            {navContent}
          </div>
          <div className="flex-1 bg-[#0b1b3d]/40" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
};
