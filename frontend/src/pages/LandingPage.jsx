import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'antd';
import {
    LoginOutlined, ReadOutlined, TeamOutlined, CalendarOutlined, FileDoneOutlined, RocketOutlined, BulbOutlined,
    BankOutlined, WalletOutlined, TrophyOutlined, FormOutlined, SearchOutlined, StarOutlined, VideoCameraOutlined, CheckCircleOutlined
} from '@ant-design/icons';
import Footer from '../components/Footer/Footer';
import Header from '../components/Header/Header';

export default function LandingPage() {
    const timelineStages = [
        { icon: <FormOutlined />, title: "Online Submission", desc: "Principal Investigators explicitly define multi-disciplinary proposals via the portal.", color: "text-blue-500", bg: "bg-blue-100" },
        { icon: <SearchOutlined />, title: "Scrutiny", desc: "Internal compliance checks ensuring eligibility, budget formats, and ethical clearances.", color: "text-indigo-500", bg: "bg-indigo-100" },
        { icon: <StarOutlined />, title: "Expert Evaluation", desc: "Blind peer-review by subject matter experts scoring across 8 innovation vectors.", color: "text-amber-500", bg: "bg-amber-100" },
        { icon: <VideoCameraOutlined />, title: "Virtual Presentation", desc: "Shortlisted candidates pitch directly to the state Screening Committee.", color: "text-purple-500", bg: "bg-purple-100" },
        { icon: <CheckCircleOutlined />, title: "Govt Approval", desc: "Final sanction orders released by the Government Committee, moving projects to Ongoing.", color: "text-emerald-500", bg: "bg-emerald-100" }
    ];

    return (
        <div className="min-h-screen flex flex-col font-sans bg-slate-50">
            {/* Header - Glassmorphism */}
            <Header />

            {/* Hero Section */}
            <main className="flex-grow">
                <section className="relative bg-animated-gradient text-white overflow-hidden">
                    <div className="absolute inset-0 bg-black/10"></div>

                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 min-h-[60vh] flex flex-col items-center justify-center gap-10 relative z-10 text-center">

                        {/* Text Content */}
                        <div className="w-full">
                            <span className="inline-block py-1 px-3 rounded-full bg-white/10 backdrop-blur-md text-blue-100 text-xs font-bold tracking-widest mb-6 border border-white/20 shadow-md uppercase">
                                State Research Funding Initiative
                            </span>
                            <h2 className="text-5xl md:text-7xl font-garamond font-bold tracking-tight mb-6 leading-tight drop-shadow-md">
                                Fueling Innovation for a <br className="hidden sm:block" />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-emerald-300">Brighter Tamil Nadu</span>
                            </h2>
                            <p className="text-xl text-blue-50 mb-10 leading-relaxed font-light max-w-3xl mx-auto drop-shadow-sm">
                                Connecting premier institutions, catalyzing cross-disciplinary breakthroughs, and driving societal impact through state-sponsored grants.
                            </p>

                            {/* CTA Buttons - Glassmorphism & Glow */}
                            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                <Link to="/login">
                                    <button className="w-full sm:w-auto h-12 px-8 bg-white/10 backdrop-blur-md border border-white/30 text-white font-semibold rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.05)] hover:shadow-[0_0_20px_rgba(59,130,246,0.4)] hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2 group">
                                        <RocketOutlined className="group-hover:scale-110 transition-transform" />
                                        Apply for Faculty Grant (₹40L)
                                    </button>
                                </Link>
                                <Link to="/login">
                                    <button className="w-full sm:w-auto h-12 px-8 bg-blue-600/60 backdrop-blur-md border border-blue-400/30 text-white font-semibold rounded-lg shadow-[0_0_15px_rgba(0,0,0,0.1)] hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-blue-500/70 transition-all duration-300 flex items-center justify-center gap-2 group">
                                        <BulbOutlined className="group-hover:scale-110 transition-transform" />
                                        Apply for Student Grant (₹20L)
                                    </button>
                                </Link>
                            </div>
                        </div>

                    </div>
                </section>

                {/* Features Section */}
                <section className="py-12 bg-slate-50 relative" id="features">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                        <div className="text-center mb-10 animate-fade-in-up">
                            <span className="text-blue-600 font-semibold tracking-wider uppercase text-xs mb-2 block">Comprehensive Support</span>
                            <h3 className="text-4xl font-garamond font-bold text-slate-900 tracking-tight">CMRG Scheme Highlights</h3>
                            <div className="h-1.5 w-16 bg-gradient-to-r from-blue-600 to-emerald-400 mx-auto mt-4 rounded-full"></div>
                        </div>

                        <div className="grid md:grid-cols-3 gap-4">
                            {/* Card 1: Eligibility */}
                            <div className="bg-white rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 group hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300">
                                <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 opacity-[0.03] group-hover:scale-[2.5] transition-transform duration-700 ease-out z-0"></div>
                                <div className="h-14 w-14 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl flex items-center justify-center mb-6 group-hover:bg-gradient-to-br group-hover:from-blue-600 group-hover:to-indigo-600 transition-all duration-300 shadow-sm relative z-10 border border-blue-100/50">
                                    <BankOutlined className="text-2xl text-blue-600 group-hover:text-white transition-colors" />
                                </div>
                                <h4 className="text-xl font-bold text-slate-800 mb-3 relative z-10 tracking-tight">Statewide Eligibility</h4>
                                <ul className="space-y-3 mb-6 relative z-10 flex-grow">
                                    <li className="flex items-start text-slate-600 text-sm"><CheckCircleOutlined className="text-emerald-500 mt-0.5 mr-2 flex-shrink-0" /> <span className="leading-snug">21 State Universities</span></li>
                                    <li className="flex items-start text-slate-600 text-sm"><CheckCircleOutlined className="text-emerald-500 mt-0.5 mr-2 flex-shrink-0" /> <span className="leading-snug">334 Govt Affiliated Colleges</span></li>
                                </ul>
                                <a href="#" className="inline-flex items-center font-bold text-blue-600 hover:text-indigo-600 transition-colors text-sm relative z-10 mt-auto group/link">
                                    View Full Eligibility List <span className="ml-1 group-hover/link:translate-x-1 transition-transform">→</span>
                                </a>
                            </div>

                            {/* Card 2: Funding */}
                            <div className="bg-white rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 group hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col">
                                <div className="absolute top-0 right-0 p-4 opacity-[0.02] z-0 pointer-events-none">
                                    <WalletOutlined className="text-8xl" />
                                </div>
                                <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 opacity-[0.03] group-hover:scale-[2.5] transition-transform duration-700 ease-out z-0"></div>
                                <div className="h-14 w-14 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl flex items-center justify-center mb-6 group-hover:bg-gradient-to-br group-hover:from-emerald-500 group-hover:to-teal-500 transition-all duration-300 shadow-sm relative z-10 border border-emerald-100/50">
                                    <WalletOutlined className="text-2xl text-emerald-600 group-hover:text-white transition-colors" />
                                </div>
                                <h4 className="text-xl font-bold text-slate-800 mb-2 relative z-10 tracking-tight">₹50 Crore Grant</h4>
                                <p className="text-slate-500 text-sm mb-6 relative z-10 leading-relaxed">Annual recurring state fund allocation.</p>
                                <div className="space-y-2 relative z-10 mt-auto">
                                    <div className="bg-slate-50/80 backdrop-blur-sm p-3 rounded-xl border border-slate-100 flex justify-between items-center group-hover:border-emerald-200/50 transition-colors">
                                        <span className="font-semibold text-slate-600 text-sm">Faculty Cap</span>
                                        <span className="bg-emerald-100/80 text-emerald-700 font-bold px-2.5 py-1 rounded-md text-xs tracking-wide">₹40 L</span>
                                    </div>
                                    <div className="bg-slate-50/80 backdrop-blur-sm p-3 rounded-xl border border-slate-100 flex justify-between items-center group-hover:border-emerald-200/50 transition-colors">
                                        <span className="font-semibold text-slate-600 text-sm">Student Cap</span>
                                        <span className="bg-emerald-100/80 text-emerald-700 font-bold px-2.5 py-1 rounded-md text-xs tracking-wide">₹20 L</span>
                                    </div>
                                </div>
                            </div>

                            {/* Card 3: Outcomes */}
                            <div className="bg-white rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 group hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col">
                                <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 opacity-[0.03] group-hover:scale-[2.5] transition-transform duration-700 ease-out z-0"></div>
                                <div className="h-14 w-14 bg-gradient-to-br from-violet-50 to-fuchsia-50 rounded-xl flex items-center justify-center mb-6 group-hover:bg-gradient-to-br group-hover:from-violet-600 group-hover:to-fuchsia-600 transition-all duration-300 shadow-sm relative z-10 border border-violet-100/50">
                                    <ReadOutlined className="text-2xl text-violet-600 group-hover:text-white transition-colors" />
                                </div>
                                <h4 className="text-xl font-bold text-slate-800 mb-2 relative z-10 tracking-tight">Desired Outcomes</h4>
                                <p className="text-slate-500 text-sm mb-6 relative z-10 leading-relaxed">
                                    Projects must culminate in measurable and deployable multidisciplinary achievements.
                                </p>
                                <div className="space-y-2 relative z-10 mt-auto">
                                    <div className="flex items-center gap-3 text-slate-700 font-semibold bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-slate-100 p-2.5 rounded-lg text-sm"><TrophyOutlined className="text-violet-500 text-lg" /> Intellectual Property</div>
                                    <div className="flex items-center gap-3 text-slate-700 font-semibold bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-slate-100 p-2.5 rounded-lg text-sm"><RocketOutlined className="text-violet-500 text-lg" /> Product Development</div>
                                    <div className="flex items-center gap-3 text-slate-700 font-semibold bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-slate-100 p-2.5 rounded-lg text-sm"><TeamOutlined className="text-violet-500 text-lg" /> Technology Transfer</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Timeline Section */}
                <section className="py-12 bg-white border-t border-slate-200 overflow-hidden" id="timeline">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-12 animate-fade-in-up">
                            <span className="text-indigo-600 font-semibold tracking-wider uppercase text-xs mb-2 block">Standard Operating Procedure</span>
                            <h3 className="text-4xl font-garamond font-bold text-slate-900 tracking-tight">Application & Approval Process</h3>
                            <div className="h-1.5 w-16 bg-indigo-500 mx-auto mt-4 rounded-full"></div>
                        </div>

                        <div className="relative border-l-2 border-indigo-100 ml-4 md:ml-8 space-y-8">
                            {timelineStages.map((stage, index) => (
                                <div key={index} className="relative pl-8 md:pl-12 animate-fade-in-up" style={{ animationDelay: `${index * 100}ms` }}>
                                    <div className={`absolute -left-5 md:-left-6 top-0 h-10 w-10 md:h-12 md:w-12 rounded-full border-4 border-white ${stage.bg} flex items-center justify-center shadow-md transition-transform hover:scale-110`}>
                                        <div className={`text-lg md:text-xl ${stage.color}`}>{stage.icon}</div>
                                    </div>
                                    <div className="bg-slate-50 p-5 rounded-lg border border-slate-200 shadow-sm hover:shadow transition-shadow">
                                        <h4 className="text-lg font-bold text-slate-800 mb-1">{stage.title}</h4>
                                        <p className="text-slate-600 text-sm leading-relaxed">{stage.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
