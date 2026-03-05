import React from 'react';
import { Link } from 'react-router-dom';
import { TrophyOutlined, LoginOutlined } from '@ant-design/icons';

export default function Header() {
    return (
        <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <img src="/gotn_logo.png" alt="TN Logo" className="h-10 w-auto drop-shadow-sm flex-shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />
                    <div className="hidden sm:flex flex-col justify-center border-l border-slate-300 pl-4 py-1">
                        <Link to="/" className="hover:opacity-80 transition-opacity">
                            <p className="text-lg font-bold text-slate-800 leading-tight font-garamond tracking-wide mb-0.5">Government of Tamil Nadu</p>
                            <p className="text-[11px] text-gray-500 font-medium leading-tight tracking-wide">Centre for Multi-disciplinary Research Grants</p>
                        </Link>
                    </div>
                </div>
                <nav className="hidden md:flex space-x-5 text-sm font-semibold items-center">
                    <a href="/#features" className="text-slate-600 hover:text-blue-600 pb-1 border-b-2 border-transparent hover:border-blue-600 transition-all">Features</a>
                    <a href="/#timeline" className="text-slate-600 hover:text-blue-600 pb-1 border-b-2 border-transparent hover:border-blue-600 transition-all">Timeline</a>
                    <Link to="/success-stories" className="text-emerald-600 hover:text-emerald-500 transition-colors flex items-center gap-1"><TrophyOutlined /> Success Stories</Link>
                    <Link to="/login" className="ml-4 h-10 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 hover:shadow-[0_4px_15px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 transition-all shadow-sm flex items-center justify-center gap-2">
                        <LoginOutlined /> Portal Login
                    </Link>
                </nav>
            </div>
        </header>
    );
}
