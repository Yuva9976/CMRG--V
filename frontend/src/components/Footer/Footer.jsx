import React from 'react';
import { Link } from 'react-router-dom';
import { SearchOutlined, TeamOutlined } from '@ant-design/icons';

export default function Footer() {
    return (
        <footer className="bg-slate-900 text-slate-300 py-16 border-t border-slate-800 relative z-10 w-full mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
                    <div className="md:col-span-2">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="h-12 w-12 bg-white rounded-lg p-1 flex items-center justify-center flex-shrink-0">
                                <img src="/gotn_logo.png" alt="TN Logo" className="h-full w-auto object-contain" onError={(e) => { e.target.style.display = 'none'; }} />
                            </div>
                            <div className="border-l border-slate-700 pl-4">
                                <h5 className="text-white font-garamond font-bold text-2xl tracking-wide">CMRG Portal</h5>
                                <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold mt-1">Government of Tamil Nadu</p>
                            </div>
                        </div>
                        <p className="text-sm text-slate-400 leading-relaxed max-w-sm mb-6">
                            The Centre for Multi-disciplinary Research Grants aims to connect premier institutions across Tamil Nadu and catalyze breakthroughs that drive immense societal impact.
                        </p>
                        <div className="flex gap-4">
                            {/* Social placeholders if needed */}
                            <a href="#" className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all"><SearchOutlined /></a>
                            <a href="#" className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all"><TeamOutlined /></a>
                        </div>
                    </div>

                    <div>
                        <h6 className="text-white font-bold mb-4 uppercase text-xs tracking-wider">Quick Links</h6>
                        <ul className="space-y-3 text-sm text-green-500 font-medium">
                            <li><Link to="/#features" className="hover:text-blue-400 transition-colors">Scheme Highlights</Link></li>
                            <li><Link to="/#timeline" className="hover:text-blue-400 transition-colors">Process Timeline</Link></li>
                            <li><Link to="/success-stories" className="hover:text-blue-400 transition-colors">Success Stories</Link></li>
                            <li><Link to="/login" className="hover:text-blue-400 transition-colors">Applicant Login</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h6 className="text-white font-bold mb-4 uppercase text-xs tracking-wider">Contact & Support</h6>
                        <ul className="space-y-3 text-sm">
                            <li className="text-slate-300">Higher Education Department, Secretariat, Chennai - 600009</li>
                            <li><a href="mailto:support@cmrg.tn.gov.in" className="text-emerald-400 hover:text-emerald-200 transition-colors font-medium">support@cmrg.tn.gov.in</a></li>
                            <li><a href="tel:+914425672233" className="text-emerald-400 hover:text-emerald-200 transition-colors font-medium">044-25672233</a></li>
                        </ul>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-medium text-slate-400">
                    <p>© {new Date().getFullYear()} Government of Tamil Nadu. All rights reserved.</p>
                    <div className="flex gap-6">
                        <a href="#" className="text-emerald-500 hover:text-emerald-300 transition-colors">Privacy Policy</a>
                        <a href="#" className="text-emerald-500 hover:text-emerald-300 transition-colors">Terms of Service</a>
                        <a href="#" className="text-emerald-500 hover:text-emerald-300 transition-colors">Accessibility</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
