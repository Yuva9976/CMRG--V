import React, { useState, useEffect } from 'react';
import { Card, Spin, Result, Typography, Divider, Badge } from 'antd';
import { TrophyOutlined, BulbOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { fetchSuccessStories } from '../api/monitoringApi';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;

export default function SuccessStories() {
    const [stories, setStories] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStories = async () => {
            try {
                const data = await fetchSuccessStories();
                setStories(data.stories || []);
            } catch (error) {
                console.error("Failed to load success stories", error);
            } finally {
                setLoading(false);
            }
        };
        loadStories();
    }, []);

    return (
        <div className="min-h-screen flex flex-col font-sans bg-slate-50">
            {/* Header (Re-used styling concept from LandingPage for consistency route-wise) */}
            <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <img src="/gotn_logo.png" alt="TN Logo" className="h-14 w-auto drop-shadow-sm" onError={(e) => { e.target.style.display = 'none'; }} />
                        <div className="border-l-2 border-slate-300 pl-4 hidden sm:block">
                            <h1 className="text-xl font-bold tracking-tight text-slate-800 leading-tight">Government of Tamil Nadu</h1>
                            <p className="text-sm font-semibold text-blue-700 tracking-wide uppercase">Centre for Multi-disciplinary Research</p>
                        </div>
                    </div>
                    <nav className="flex space-x-6 text-sm font-medium">
                        <Link to="/" className="text-slate-600 hover:text-blue-600 transition">Home</Link>
                        <Link to="/login" className="text-slate-600 hover:text-blue-600 transition">Portal Login</Link>
                    </nav>
                </div>
            </header>

            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">

                {/* Showcase Header Section */}
                <div className="text-center mb-16 relative">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-12 opacity-5 pointer-events-none">
                        <TrophyOutlined style={{ fontSize: '180px' }} />
                    </div>
                    <span className="inline-block py-1 px-3 rounded-full bg-yellow-100 text-yellow-800 text-xs font-bold tracking-widest uppercase mb-4 border border-yellow-200">
                        Section 23 - Hall of Fame
                    </span>
                    <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-6">
                        CMRG <span className="text-blue-600">Success Stories</span>
                    </h2>
                    <p className="max-w-3xl mx-auto text-lg text-slate-500 font-light leading-relaxed">
                        Discover the completed research projects funded by the Government of Tamil Nadu that have successfully translated rigorous academic inquiry into tangible patents and products generating lasting societal impact.
                    </p>
                </div>

                <Divider className="border-slate-200 mb-12" />

                {/* Grid Content */}
                {loading ? (
                    <div className="flex justify-center p-20">
                        <Spin size="large" tip="Loading Success Stories..." />
                    </div>
                ) : stories.length === 0 ? (
                    <Result
                        status="info"
                        title="No Completed Projects Yet"
                        subTitle="Check back soon for finalized CMRG research breakthroughs."
                    />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-20">
                        {stories.map(story => (
                            <div key={story.id} className="group relative bg-white rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden">
                                {/* Decorative Glow Background Map */}
                                <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 opacity-[0.03] group-hover:scale-[2.5] transition-transform duration-700 ease-out z-0"></div>

                                {/* Top colored bar based on standard styling */}
                                <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-indigo-600 relative z-10"></div>

                                <div className="p-6 flex-grow flex flex-col relative z-10">
                                    <div className="flex justify-between items-start mb-4">
                                        <Badge count={story.category} style={{ backgroundColor: '#f1f5f9', color: '#475569', fontWeight: 'bold', boxShadow: '0 0 0 1px #cbd5e1 inset', borderRadius: '4px', fontSize: '11px', padding: '0 8px' }} />
                                        <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase">
                                            Completed • {dayjs(story.closed_at).format('MMM YYYY')}
                                        </div>
                                    </div>

                                    <h3 className="text-xl font-bold text-slate-800 leading-snug mb-5 line-clamp-3 group-hover:text-blue-700 transition-colors tracking-tight">
                                        {story.title}
                                    </h3>

                                    <div className="mt-auto pt-4 border-t border-slate-100/60 pb-2">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-blue-600 font-bold border border-blue-100/50 flex-shrink-0 shadow-sm">
                                                {story.pi_name.charAt(0)}
                                            </div>
                                            <div className="overflow-hidden">
                                                <p className="text-sm font-bold text-slate-800 tracking-tight truncate">{story.pi_name}</p>
                                                <p className="text-xs text-slate-500 truncate">{story.institution}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Base Metrics Bar */}
                                <div className="bg-slate-50/80 backdrop-blur-sm p-4 border-t border-slate-100 flex justify-around relative z-10">
                                    <div className="text-center group-hover:transform group-hover:scale-105 transition-transform duration-300">
                                        <div className="flex items-center justify-center gap-2 mb-1">
                                            <SafetyCertificateOutlined className="text-emerald-500 text-lg" />
                                            <span className="text-xl font-black text-slate-800">{story.patents_generated}</span>
                                        </div>
                                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Patents</span>
                                    </div>

                                    <div className="w-px bg-slate-200/60"></div>

                                    <div className="text-center group-hover:transform group-hover:scale-105 transition-transform duration-300">
                                        <div className="flex items-center justify-center gap-2 mb-1">
                                            <BulbOutlined className="text-amber-500 text-xl" />
                                            <span className="text-xl font-black text-slate-800">{story.products_developed}</span>
                                        </div>
                                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Products</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="bg-slate-900 text-slate-400 py-8 border-t border-slate-800 mt-auto">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-sm">© 2026 Centre for Multi-disciplinary Research Grants. Government of Tamil Nadu.</p>
                </div>
            </footer>
        </div>
    );
}
