// src/pages/MyApplications.jsx
import React, { useEffect, useState } from 'react';
import {
    Table, Tag, Typography, Button, Spin, Empty, Alert,
    Card, Tooltip, Badge,
} from 'antd';
import {
    FileTextOutlined, ReloadOutlined, FormOutlined,
    ExclamationCircleOutlined,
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
    Ongoing: 'cyan',
    Completed: 'green',
};

const STATUS_BADGE = {
    Submitted: 'processing',
    Under_Scrutiny: 'warning',
    Under_Expert_Review: 'processing',
    Approved: 'success',
    Rejected: 'error',
    Return_for_Correction: 'warning',
    Ongoing: 'processing',
    Completed: 'success',
};

const toINR = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

export default function MyApplications() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [proposals, setProposals] = useState([]);

    const fetchData = () => {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('cmrg_token');

        api.get('/my-proposals', { headers: { Authorization: `Bearer ${token}` } })
            .then(({ data }) => {
                if (data.success) setProposals(data.proposals);
            })
            .catch((err) => {
                setError(err.response?.data?.error || 'Failed to load your applications. Please try again.');
            })
            .finally(() => setLoading(false));
    };

    useEffect(fetchData, []);

    const cols = [
        {
            title: 'Proposal Title', dataIndex: 'title', ellipsis: true,
            render: (t, r) => (
                <div>
                    <Text strong className="text-slate-800 text-sm">{t}</Text>
                    <div className="text-[11px] text-slate-400 mt-0.5">{r.discipline || '—'}</div>
                </div>
            ),
        },
        {
            title: 'Type', dataIndex: 'type', width: 130,
            render: (t) => (
                <Tag color={t === 'Faculty-led' ? 'blue' : 'purple'} className="rounded-full px-3 text-xs">{t}</Tag>
            ),
        },
        {
            title: 'Budget', dataIndex: 'budget_total', width: 150,
            render: (v) => <Text className="font-bold text-slate-700 text-sm">{toINR(v)}</Text>,
        },
        {
            title: 'Status', dataIndex: 'status', width: 200,
            render: (s) => (
                <Badge
                    status={STATUS_BADGE[s] || 'default'}
                    text={
                        <Tag
                            color={STATUS_COLOR[s]}
                            className="rounded-full px-3 border-0 text-xs"
                        >
                            {s?.replace(/_/g, ' ')}
                        </Tag>
                    }
                />
            ),
        },
        {
            title: 'Submitted', dataIndex: 'submitted_at', width: 130,
            render: (d) => d
                ? <Text className="text-xs text-slate-500">{new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</Text>
                : <Text type="secondary" className="text-xs">—</Text>,
        },
        {
            title: 'Institution', dataIndex: 'institution_name', width: 180, ellipsis: true,
            render: (n) => <Text className="text-xs text-slate-500">{n || '—'}</Text>,
        },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-96">
                <Spin size="large" tip="Loading your applications…" />
            </div>
        );
    }

    return (
        <div className="p-8 space-y-6 animate-fade-in-up">
            {/* Header */}
            <header className="flex justify-between items-end">
                <div>
                    <Text className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1 block">
                        <FileTextOutlined className="mr-1" />My Proposals
                    </Text>
                    <Title level={2} className="!mb-0 !text-slate-800 !font-black tracking-tight">
                        My Applications
                    </Title>
                </div>
                <div className="flex gap-2">
                    <Tooltip title="Refresh">
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={fetchData}
                            className="rounded-xl"
                        />
                    </Tooltip>
                    <Button
                        type="primary"
                        icon={<FormOutlined />}
                        onClick={() => navigate('/apply')}
                        className="rounded-xl font-semibold"
                    >
                        New Proposal
                    </Button>
                </div>
            </header>

            {/* Error */}
            {error && (
                <Alert
                    message={error}
                    type="error"
                    showIcon
                    icon={<ExclamationCircleOutlined />}
                    closable
                    action={
                        <Button size="small" onClick={fetchData}>Retry</Button>
                    }
                />
            )}

            {/* Table / Empty */}
            <Card
                className="glass-card rounded-2xl border-0 shadow-lg overflow-hidden"
                styles={{ body: { padding: 0 } }}
            >
                {proposals.length === 0 && !error ? (
                    <div className="py-16 flex flex-col items-center justify-center">
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={
                                <div className="text-center space-y-3">
                                    <Title level={4} className="!mb-1 !text-slate-700">No Applications Yet</Title>
                                    <Text type="secondary" className="text-sm block">
                                        You haven't submitted any proposals. Start your first application now.
                                    </Text>
                                    <Button
                                        type="primary"
                                        icon={<FormOutlined />}
                                        onClick={() => navigate('/apply')}
                                        className="mt-2 rounded-xl font-semibold"
                                    >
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
                        pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total) => `${total} proposal${total !== 1 ? 's' : ''}` }}
                        size="middle"
                        className="premium-table"
                        rowClassName="hover:bg-blue-50/30 transition-colors"
                    />
                )}
            </Card>

            <Text type="secondary" className="text-xs block text-center">
                Showing proposals submitted under your account. Contact admin for status queries.
            </Text>
        </div>
    );
}
