// src/components/DashboardLayout/DashboardLayout.jsx
import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Badge, Avatar, Tooltip, Dropdown } from 'antd';
import {
    DashboardOutlined, FormOutlined, FileTextOutlined,
    BellOutlined, UserOutlined, LogoutOutlined, DownOutlined,
    MenuFoldOutlined, MenuUnfoldOutlined, SettingOutlined,
    BookOutlined, HomeOutlined, ExperimentOutlined, TeamOutlined, BankOutlined
} from '@ant-design/icons';
import Footer from '../Footer/Footer';

// ─── Navigation items ─────────────────────────────────────────────────────────

const NAV_ITEMS = [
    {
        group: 'Main',
        items: [
            { label: 'Dashboard', to: '/applicant', icon: <DashboardOutlined /> },
            { label: 'Apply Online', to: '/apply', icon: <FormOutlined /> },
            { label: 'My Applications', to: '/my-apps', icon: <FileTextOutlined /> },
            { label: 'Project Monitoring', to: '/monitoring/applicant', icon: <BookOutlined /> },
        ],
    },
    {
        group: 'Expert Panel',
        items: [
            { label: 'Expert Dashboard', to: '/expert', icon: <ExperimentOutlined /> },
        ],
    },
    {
        group: 'Screening Committee',
        items: [
            { label: 'Screening Dashboard', to: '/screening', icon: <TeamOutlined /> },
        ],
    },
    {
        group: 'Admin',
        items: [
            { label: 'Admin Dashboard', to: '/admin', icon: <SettingOutlined /> },
            { label: 'Monitoring Panel', to: '/monitoring/admin', icon: <BookOutlined /> },
        ],
    },
    {
        group: 'Government Committee',
        items: [
            { label: 'Govt. Dashboard', to: '/government', icon: <BankOutlined /> },
        ],
    },
];

// ─── Individual nav link ──────────────────────────────────────────────────────

function SidebarLink({ to, icon, label, collapsed }) {
    return (
        <NavLink
            to={to}
            end={to === '/apply'}
            className={({ isActive }) =>
                [
                    'flex items-center gap-3 px-4 py-3 mx-3 mb-1.5 rounded-xl no-underline hover:no-underline focus:no-underline',
                    'text-[17px] transition-all duration-300 relative overflow-hidden group cursor-pointer',
                    isActive
                        ? 'text-white font-semibold bg-blue-600/10 border-l-[3px] border-blue-500 shadow-[inset_4px_0_12px_rgba(59,130,246,0.1)]'
                        : 'text-slate-400 font-medium hover:text-white hover:bg-white/5 border-l-[3px] border-transparent',
                ].join(' ')
            }
        >
            {/* Icon */}
            <span className="text-base flex-shrink-0 w-5 flex justify-center">
                {icon}
            </span>

            {/* Label — hidden when collapsed */}
            {!collapsed && (
                <span className="truncate transition-opacity duration-200">{label}</span>
            )}

            {/* Tooltip when collapsed */}
            {collapsed && (
                <span
                    className="
            absolute left-full ml-2 px-2 py-1 rounded bg-slate-800 text-white text-xs
            whitespace-nowrap opacity-0 group-hover:opacity-100
            pointer-events-none transition-opacity duration-150 z-50
          "
                >
                    {label}
                </span>
            )}
        </NavLink>
    );
}

// ─── Main Layout ──────────────────────────────────────────────────────────────

export default function DashboardLayout() {
    const navigate = useNavigate();
    const [collapsed, setCollapsed] = useState(false);
    const sidebarW = collapsed ? 'w-16' : 'w-56';
    const user = JSON.parse(localStorage.getItem('cmrg_user')) || { name: 'Guest', email: '', role: '' };

    const filteredNav = NAV_ITEMS.map(group => ({
        ...group,
        items: group.items.filter(item => {
            if (group.group === 'Main') return ['Faculty_PI', 'Student_PI'].includes(user.role);
            if (group.group === 'Expert Panel') return user.role === 'Expert';
            if (group.group === 'Screening Committee') return user.role === 'Screening_Committee';
            if (group.group === 'Admin') return user.role === 'Admin';
            if (group.group === 'Government Committee') return user.role === 'Government_Committee';
            return false;
        })
    })).filter(group => group.items.length > 0);

    const handleMenuClick = ({ key }) => {
        if (key === 'logout') {
            localStorage.removeItem('cmrg_token');
            localStorage.removeItem('cmrg_user');
            navigate('/login');
        } else if (key === 'profile' || key === 'settings') {
            navigate('/profile');
        }
    };


    const userMenu = {
        onClick: handleMenuClick,
        items: [
            { key: 'profile', label: 'My Profile', icon: <UserOutlined /> },
            { key: 'settings', label: 'Settings', icon: <SettingOutlined /> },
            { type: 'divider' },
            { key: 'logout', label: 'Sign Out', icon: <LogoutOutlined />, danger: true },
        ],
    };


    return (
        <div className="flex h-screen overflow-hidden bg-gray-50 font-garamond relative">
            {/* ── SIDEBAR ─────────────────────────────────────────────────────────── */}
            <aside
                className={`
          ${sidebarW} flex-shrink-0 bg-[#020617] text-white
          flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.1)] border-r border-slate-800/50
          transition-all duration-400 ease-out overflow-hidden z-40 relative h-full
        `}
            >
                {/* Decorative sleek background glow */}
                <div className="absolute top-0 left-0 w-full h-64 bg-blue-600/5 blur-[100px] pointer-events-none"></div>
                {/* Brand / Logo block */}
                <div className={`
          flex items-center gap-3 px-5 py-6 border-b border-slate-800/40 relative z-10
          ${collapsed ? 'justify-center' : ''}
        `}>
                    <div className="
            w-10 h-10 rounded-xl flex-shrink-0
            bg-gradient-to-tr from-blue-600 to-indigo-500
            flex items-center justify-center text-white font-extrabold text-sm
            shadow-[0_0_20px_rgba(59,130,246,0.5)] border border-white/10
          ">
                        CG
                    </div>
                    {!collapsed && (
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate leading-tight">CMRG Portal</p>
                            <p className="text-[10px] text-slate-400 truncate">Govt. of Tamil Nadu</p>
                        </div>
                    )}
                </div>

                {/* Navigation groups */}
                <nav className="flex-1 overflow-y-auto py-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-700">
                    {filteredNav.map((group) => (
                        <div key={group.group}>
                            {!collapsed && (
                                <p className="px-4 mb-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500">
                                    {group.group}
                                </p>
                            )}
                            {group.items.map((item) => (
                                <SidebarLink key={item.to} {...item} collapsed={collapsed} />
                            ))}
                        </div>
                    ))}
                </nav>

                {/* Collapse toggle */}
                <div className="border-t border-slate-700/60 px-2 py-3 mt-auto flex-shrink-0">
                    <button
                        onClick={() => setCollapsed((c) => !c)}
                        className="
              w-full flex items-center justify-center gap-2 px-3 py-2
              rounded-lg text-slate-400 hover:bg-slate-700/70 hover:text-white
              text-sm transition-all duration-200
            "
                    >
                        {collapsed ? <MenuUnfoldOutlined /> : (
                            <>
                                <MenuFoldOutlined />
                                <span className="text-xs">Collapse</span>
                            </>
                        )}
                    </button>
                </div>
            </aside>

            {/* ── RIGHT COLUMN ────────────────────────────────────────────────────── */}
            <div className="flex-1 flex flex-col h-full overflow-hidden transition-all duration-300 ease-in-out">
                {/* ── HEADER ──────────────────────────────────────────────────────── */}
                <header className="
          sticky top-0 z-30 h-16 flex-shrink-0
          bg-white/70 backdrop-blur-xl border-b border-slate-200/40 shadow-[0_1px_2px_rgba(0,0,0,0.03)]
          flex items-center justify-between px-6
        ">
                    {/* Left: GoTN logo + portal name */}
                    <div className="flex items-center gap-4">
                        <img
                            src="/gotn_logo.png"
                            alt="Government of Tamil Nadu"
                            className="h-10 w-auto object-contain flex-shrink-0"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <div className="hidden sm:flex flex-col justify-center border-l border-gray-300 pl-4 py-1">
                            <p className="text-lg font-bold text-tn-blue leading-tight font-garamond tracking-wide mb-0.5">Government of Tamil Nadu</p>
                            <p className="text-[11px] text-gray-500 font-medium leading-tight tracking-wide">
                                Centre for Multi-disciplinary Research Grants
                            </p>
                        </div>
                    </div>

                    {/* Right: actions */}
                    <div className="flex items-center gap-4">
                        {/* Notification bell */}
                        <Tooltip title="Notifications">
                            <Badge count={3} size="small" offset={[-3, 3]}>
                                <button className="
                  w-10 h-10 rounded-full flex items-center justify-center
                  text-slate-500 hover:bg-black/5 hover:text-slate-800
                  transition-all duration-200 outline-none
                ">
                                    <BellOutlined className="text-[20px]" />
                                </button>
                            </Badge>
                        </Tooltip>

                        {/* Divider */}
                        <div className="h-6 w-[1px] bg-slate-200 mx-2" />

                        {/* User avatar dropdown (Elegant Pill style) */}
                        <Dropdown menu={userMenu} trigger={['click']} placement="bottomRight" overlayClassName="w-56">
                            <button className="flex items-center gap-3 group px-2 py-1 rounded-full hover:bg-black/[0.03] transition-colors outline-none cursor-pointer">
                                <div className="hidden md:flex flex-col text-right">
                                    <span className="text-sm font-semibold text-slate-700 group-hover:text-blue-600 transition-colors leading-tight">
                                        {user.name}
                                    </span>
                                    <span className="text-[11px] font-medium text-slate-400 leading-tight">
                                        {user.role}
                                    </span>
                                </div>
                                <div className="relative flex items-center">
                                    <Avatar
                                        size={38}
                                        className="bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-sm ring-2 ring-white/50 group-hover:ring-blue-100 transition-all font-semibold"
                                        icon={<UserOutlined />}
                                    />
                                    <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-[2px] shadow-sm">
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                                    </div>
                                </div>
                                <DownOutlined className="text-[10px] text-slate-400 group-hover:text-slate-600 transition-colors ml-1 hidden sm:block" />
                            </button>
                        </Dropdown>
                    </div>
                </header>

                {/* ── MAIN CONTENT ────────────────────────────────────────────────── */}
                <main className="flex-1 overflow-y-auto bg-gray-50 flex flex-col font-garamond">
                    <div className="flex-1 flex flex-col relative w-full">
                        <Outlet />
                    </div>
                    <Footer />
                </main>
            </div>
        </div>
    );
}
