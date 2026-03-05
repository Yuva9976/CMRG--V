// src/pages/DashboardHome.jsx
import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Progress, Tag, Table, Button, Spin, Empty, Alert } from 'antd';
import {
    FileTextOutlined, CheckCircleOutlined, ClockCircleOutlined,
    DollarOutlined, SyncOutlined, ExclamationCircleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const { Title, Text } = Typography;

const STATUS_COLOR = {
    Submitted: 'blue',
    Under_Scrutiny: 'orange',
    Under_Expert_Review: 'purple',
    Approved: 'success',
    Rejected: 'error',
    Return_for_Correction: 'warning',
};

const toINR = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

export default function DashboardHome() {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('cmrg_user') || '{}');

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [stats, setStats] = useState({ total: 0, submitted: 0, under_scrutiny: 0, approved: 0, rejected: 0, return_for_correction: 0, total_budget: 0 });
    const [proposals, setProposals] = useState([]);

    useEffect(() => {
        const token = localStorage.getItem('cmrg_token');
        if (!token) return;

        api.get('/my-proposals', { headers: { Authorization: `Bearer ${token}` } })
            .then(({ data }) => {
                if (data.success) {
                    setStats(data.stats);
                    setProposals(data.proposals);
                }
            })
            .catch((err) => {
                setError(err.response?.data?.error || 'Failed to load dashboard data. Please try again.');
            })
            .finally(() => setLoading(false));
    }, []);

    const cols = [
        { title: '#', dataIndex: 'id', width: 60 },
        { title: 'Title', dataIndex: 'title', ellipsis: true },
        {
            title: 'Type', dataIndex: 'type', width: 130,
            render: (t) => <Tag color={t === 'Faculty-led' ? 'blue' : 'purple'} className="rounded-full px-3">{t}</Tag>,
        },
        {
            title: 'Budget', dataIndex: 'budget_total', width: 140,
            render: (v) => <Text className="font-bold text-slate-700">{toINR(v)}</Text>,
        },
        {
            title: 'Status', dataIndex: 'status', width: 190,
            render: (s) => <Tag color={STATUS_COLOR[s]} className="rounded-full px-3 border-0">{s.replace(/_/g, ' ')}</Tag>,
        },
    ];

    const statCards = [
        { label: 'Total Proposals', value: stats.total, icon: <FileTextOutlined />, gradient: 'from-blue-600 to-indigo-600', shadowColor: 'rgba(59,130,246,0.2)' },
        { label: 'Pending Review', value: stats.submitted + stats.under_scrutiny, icon: <ClockCircleOutlined />, gradient: 'from-amber-500 to-orange-500', shadowColor: 'rgba(245,158,11,0.2)' },
        { label: 'Approved', value: stats.approved, icon: <CheckCircleOutlined />, gradient: 'from-emerald-500 to-teal-500', shadowColor: 'rgba(16,185,129,0.2)' },
        { label: 'Total Grant Applied', value: toINR(stats.total_budget), icon: <DollarOutlined />, gradient: 'from-indigo-600 to-violet-600', shadowColor: 'rgba(79,70,229,0.2)' },
    ];

    const funnelRows = [
        { label: 'Submitted', val: stats.submitted, pct: stats.total ? Math.round((stats.submitted / stats.total) * 100) : 0, color: '#3b82f6' },
        { label: 'Under Scrutiny', val: stats.under_scrutiny, pct: stats.total ? Math.round((stats.under_scrutiny / stats.total) * 100) : 0, color: '#f59e0b' },
        { label: 'Expert Review', val: stats.under_expert_review, pct: stats.total ? Math.round((stats.under_expert_review / stats.total) * 100) : 0, color: '#8b5cf6' },
        { label: 'Approved', val: stats.approved, pct: stats.total ? Math.round((stats.approved / stats.total) * 100) : 0, color: '#22c55e' },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Spin size="large" tip="Loading your dashboard…" />
            </div>
        );
    }

    return (
        <div className="p-8 space-y-8 animate-fade-in-up">
            {/* Page heading */}
            <header className="flex justify-between items-end">
                <div>
                    <Text className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1 block">Quick Overview</Text>
                    <Title level={2} className="!mb-0 !text-slate-800 !font-black tracking-tight">My Dashboard</Title>
                </div>
                <div className="text-right hidden sm:block">
                    <Text className="text-sm font-medium text-slate-400">Welcome, <span className="text-slate-800 font-bold">{user.name || 'Applicant'}</span></Text>
                    <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                        {new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                </div>
            </header>

            {/* Error banner */}
            {error && (
                <Alert message={error} type="error" showIcon icon={<ExclamationCircleOutlined />} closable />
            )}

            {/* Get started banner — shown only when no proposals yet */}
            {!error && !loading && stats.total === 0 && (
                <div className="glass-card rounded-2xl p-6 border-l-4 border-blue-500 bg-blue-50/40 flex items-center justify-between gap-4">
                    <div>
                        <Text className="text-sm font-bold text-blue-700 block mb-1">👋 Welcome to CMRG Portal!</Text>
                        <Text className="text-sm text-slate-600">
                            You haven't submitted any proposals yet. Click <strong>Apply Online</strong> in the sidebar or use the button below to get started.
                        </Text>
                    </div>
                    <Button
                        type="primary"
                        icon={<SyncOutlined />}
                        onClick={() => navigate('/apply')}
                        className="flex-shrink-0 rounded-xl font-semibold"
                    >
                        Apply Now
                    </Button>
                </div>
            )}

            {/* Stat cards */}
            <Row gutter={[24, 24]}>
                {statCards.map((s) => (
                    <Col xs={12} lg={6} key={s.label}>
                        <div className="glass-card premium-hover rounded-2xl p-6 relative overflow-hidden h-full">
                            <div className="flex justify-between items-start z-10 relative">
                                <div className="space-y-1">
                                    <Text className="text-[11px] font-black text-slate-400 uppercase tracking-wider">{s.label}</Text>
                                    <h3 className="text-3xl font-black text-slate-800 tracking-tighter leading-tight">{s.value}</h3>
                                </div>
                                <div
                                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${s.gradient} flex items-center justify-center text-white text-xl shadow-xl transition-transform duration-500`}
                                    style={{ boxShadow: `0 8px 24px ${s.shadowColor}` }}
                                >
                                    {s.icon}
                                </div>
                            </div>
                            <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-gradient-to-br ${s.gradient} opacity-[0.03] blur-3xl pointer-events-none" />
                        </div>
                    </Col>
                ))}
            </Row>

            {/* Progress + recent table */}
            <Row gutter={[24, 24]}>
                {/* Approval funnel */}
                <Col xs={24} lg={8}>
                    <Card
                        title={<span className="text-sm font-black text-slate-800 tracking-tight">My Proposal Funnel</span>}
                        className="glass-card rounded-2xl border-0 overflow-hidden h-full shadow-lg"
                        styles={{ body: { padding: '24px' } }}
                    >
                        {stats.total === 0 ? (
                            <Empty description="No proposals yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        ) : (
                            funnelRows.map((r) => (
                                <div key={r.label} className="mb-5 last:mb-0">
                                    <div className="flex justify-between items-center mb-1.5">
                                        <Text className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">{r.label}</Text>
                                        <Text className="text-xs font-black text-slate-800">{r.val}</Text>
                                    </div>
                                    <Progress percent={r.pct} strokeColor={r.color} showInfo={false} size="small" className="m-0" />
                                </div>
                            ))
                        )}
                    </Card>
                </Col>

                {/* Recent proposals table */}
                <Col xs={24} lg={16}>
                    <Card
                        title={
                            <div className="flex justify-between items-center w-full pr-4">
                                <span className="text-sm font-black text-slate-800 tracking-tight">My Proposals</span>
                                <Button
                                    type="link"
                                    size="small"
                                    className="text-[11px] font-bold uppercase tracking-widest text-blue-600"
                                    onClick={() => navigate('/apply')}
                                >
                                    + New Proposal
                                </Button>
                            </div>
                        }
                        className="glass-card rounded-2xl border-0 overflow-hidden shadow-lg"
                        styles={{ body: { padding: 0 } }}
                    >
                        {proposals.length === 0 && !error ? (
                            <div className="p-8 text-center">
                                <Empty
                                    description={
                                        <div className="space-y-2">
                                            <p className="text-slate-600 font-medium">You haven't submitted any proposals yet.</p>
                                            <Button type="primary" onClick={() => navigate('/apply')} icon={<SyncOutlined />}>
                                                Apply Now
                                            </Button>
                                        </div>
                                    }
                                />
                            </div>
                        ) : (
                            <Table
                                dataSource={proposals}
                                columns={cols}
                                rowKey="id"
                                pagination={{ pageSize: 5, showSizeChanger: false }}
                                size="small"
                                className="premium-table"
                            />
                        )}
                    </Card>
                </Col>
            </Row>
        </div>
    );
}
