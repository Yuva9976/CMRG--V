// src/pages/ExpertDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
    Table, Tag, Button, Modal, Form, Slider, Select, Input,
    Spin, Alert, Badge, Tooltip, message, Divider, Typography,
    Rate, Progress, Empty,
} from 'antd';
import {
    ExperimentOutlined, CheckCircleFilled, StarFilled,
    FileSearchOutlined, BulbOutlined, BarChartOutlined,
    DollarOutlined, SafetyCertificateOutlined, ReloadOutlined,
    ClockCircleOutlined, EyeOutlined,
} from '@ant-design/icons';
import { fetchExpertProposals, submitEvaluation } from '../api/expertApi';

const { TextArea } = Input;
const { Option } = Select;
const { Text, Title } = Typography;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toINR = (n) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency', currency: 'INR', maximumFractionDigits: 0,
    }).format(Number(n) || 0);

const STATUS_COLOR = {
    Under_Expert_Review: 'blue',
    Expert_Review_Complete: 'green',
    Approved: 'success',
    Rejected: 'error',
    Under_Scrutiny: 'gold',
    Submitted: 'default',
};

const SCORE_COLOR = (v) => {
    if (v >= 8) return 'text-emerald-600';
    if (v >= 5) return 'text-amber-500';
    return 'text-red-500';
};

const SCORE_BG = (v) => {
    if (v >= 8) return 'bg-emerald-50 border-emerald-200';
    if (v >= 5) return 'bg-amber-50 border-amber-200';
    return 'bg-red-50 border-red-200';
};

const REC_TAG = {
    Recommended: { color: 'green', label: '✅ Recommended' },
    Not_Recommended: { color: 'red', label: '❌ Not Recommended' },
    Needs_Revision: { color: 'orange', label: '🔄 Needs Revision' },
};

// ─── Score card sub-component ─────────────────────────────────────────────────

function ScoreCard({ icon, label, value, max = 10, description, color = 'blue' }) {
    const pct = Math.round((value / max) * 100);
    const colorVariants = {
        blue: { ring: 'ring-blue-200', bg: 'bg-blue-50', text: 'text-blue-600', bar: '#3b82f6' },
        violet: { ring: 'ring-violet-200', bg: 'bg-violet-50', text: 'text-violet-600', bar: '#7c3aed' },
        emerald: { ring: 'ring-emerald-200', bg: 'bg-emerald-50', text: 'text-emerald-600', bar: '#10b981' },
    };
    const c = colorVariants[color];
    return (
        <div className={`rounded-xl border ${c.ring} ${c.bg} p-4 flex flex-col gap-2`}>
            <div className="flex items-center gap-2">
                <span className={`text-lg ${c.text}`}>{icon}</span>
                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</span>
            </div>
            <div className={`text-3xl font-black ${c.text}`}>
                {value ?? '—'}<span className="text-base font-normal text-slate-400">/{max}</span>
            </div>
            <Progress percent={pct} size="small" showInfo={false} strokeColor={c.bar} trailColor="#e2e8f0" />
            <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        </div>
    );
}

// ─── Evaluation Form Modal ────────────────────────────────────────────────────

function EvaluationModal({ proposal, onClose, onSuccess }) {
    const [form] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);

    // Pre-fill if already evaluated
    useEffect(() => {
        if (proposal?.eval_id) {
            form.setFieldsValue({
                innovation_score: proposal.innovation_score,
                feasibility_score: proposal.feasibility_score,
                budget_score: proposal.budget_score,
                final_recommendation: proposal.final_recommendation,
                comments: proposal.comments,
            });
        } else {
            form.resetFields();
        }
    }, [proposal, form]);

    const handleSubmit = async (values) => {
        setSubmitting(true);
        try {
            await submitEvaluation(proposal.id, { expert_id: 1, ...values });
            message.success('Evaluation submitted! Status updated to Expert Review Complete.');
            onSuccess();
        } catch (err) {
            const msg = err?.response?.data?.error || 'Submission failed. Please try again.';
            message.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const innoWatch = Form.useWatch('innovation_score', form) ?? 5;
    const feasWatch = Form.useWatch('feasibility_score', form) ?? 5;
    const budgWatch = Form.useWatch('budget_score', form) ?? 5;
    const avgScore = ((innoWatch + feasWatch + budgWatch) / 3).toFixed(1);

    if (!proposal) return null;

    return (
        <Modal
            open={!!proposal}
            onCancel={onClose}
            footer={null}
            width={780}
            centered
            title={null}
            styles={{ body: { padding: 0 } }}
        >
            <div className="flex flex-col">
                {/* Header */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-t-lg px-6 py-5">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Proposal #{proposal.id}</p>
                            <h2 className="text-white font-bold text-base leading-snug mb-2">{proposal.title}</h2>
                            <div className="flex flex-wrap gap-2">
                                <span className="px-2 py-0.5 rounded-full bg-blue-800 text-blue-200 text-xs font-medium">
                                    {proposal.proposal_type}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 text-xs">
                                    {proposal.discipline}
                                </span>
                                {proposal.budget_total && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-900 text-emerald-300 text-xs font-medium">
                                        {toINR(proposal.budget_total)}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="text-center flex-shrink-0">
                            <div className={`text-2xl font-black ${avgScore >= 7 ? 'text-emerald-400' : avgScore >= 5 ? 'text-amber-400' : 'text-red-400'}`}>
                                {avgScore}
                            </div>
                            <div className="text-[10px] text-slate-400 uppercase tracking-widest">Avg Score</div>
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* Existing eval badge */}
                    {proposal.eval_id && (
                        <div className="mb-4 flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-sm text-green-700">
                            <CheckCircleFilled className="text-green-500" />
                            Previously evaluated — updating your scores will overwrite the previous submission.
                        </div>
                    )}

                    {/* Live score preview cards */}
                    <div className="grid grid-cols-3 gap-3 mb-5">
                        <ScoreCard
                            icon={<BulbOutlined />}
                            label="Innovation"
                            value={innoWatch}
                            color="blue"
                            description="Novelty and originality of the research idea"
                        />
                        <ScoreCard
                            icon={<BarChartOutlined />}
                            label="Feasibility"
                            value={feasWatch}
                            color="violet"
                            description="Practicality of methodology and timeline"
                        />
                        <ScoreCard
                            icon={<DollarOutlined />}
                            label="Budget"
                            value={budgWatch}
                            color="emerald"
                            description="Appropriateness of cost breakdown"
                        />
                    </div>

                    <Form
                        form={form}
                        layout="vertical"
                        onFinish={handleSubmit}
                        initialValues={{ innovation_score: 5, feasibility_score: 5, budget_score: 5 }}
                    >
                        {/* Innovation Score */}
                        <Form.Item
                            name="innovation_score"
                            label={
                                <span className="font-semibold text-slate-700 flex items-center gap-1">
                                    <BulbOutlined className="text-blue-500" /> Innovation Score (1–10)
                                </span>
                            }
                            rules={[{ required: true, message: 'Required' }]}
                        >
                            <Slider
                                min={1} max={10} marks={{ 1: '1', 5: '5', 10: '10' }}
                                tooltip={{ formatter: (v) => `${v}/10` }}
                            />
                        </Form.Item>

                        {/* Feasibility Score */}
                        <Form.Item
                            name="feasibility_score"
                            label={
                                <span className="font-semibold text-slate-700 flex items-center gap-1">
                                    <BarChartOutlined className="text-violet-500" /> Feasibility Score (1–10)
                                </span>
                            }
                            rules={[{ required: true, message: 'Required' }]}
                        >
                            <Slider
                                min={1} max={10} marks={{ 1: '1', 5: '5', 10: '10' }}
                                tooltip={{ formatter: (v) => `${v}/10` }}
                            />
                        </Form.Item>

                        {/* Budget Justification Score */}
                        <Form.Item
                            name="budget_score"
                            label={
                                <span className="font-semibold text-slate-700 flex items-center gap-1">
                                    <DollarOutlined className="text-emerald-500" /> Budget Justification Score (1–10)
                                </span>
                            }
                            rules={[{ required: true, message: 'Required' }]}
                        >
                            <Slider
                                min={1} max={10} marks={{ 1: '1', 5: '5', 10: '10' }}
                                tooltip={{ formatter: (v) => `${v}/10` }}
                            />
                        </Form.Item>

                        {/* Final Recommendation */}
                        <Form.Item
                            name="final_recommendation"
                            label={
                                <span className="font-semibold text-slate-700 flex items-center gap-1">
                                    <SafetyCertificateOutlined className="text-slate-500" /> Final Recommendation
                                </span>
                            }
                            rules={[{ required: true, message: 'Please select a recommendation' }]}
                        >
                            <Select placeholder="Select your recommendation" size="large">
                                <Option value="Recommended">
                                    <span className="text-emerald-600 font-medium">✅ Recommended — Proceed for Approval</span>
                                </Option>
                                <Option value="Needs_Revision">
                                    <span className="text-amber-600 font-medium">🔄 Needs Revision — Request Corrections</span>
                                </Option>
                                <Option value="Not_Recommended">
                                    <span className="text-red-600 font-medium">❌ Not Recommended — Reject Proposal</span>
                                </Option>
                            </Select>
                        </Form.Item>

                        {/* Comments */}
                        <Form.Item
                            name="comments"
                            label={<span className="font-semibold text-slate-700">Detailed Comments / Remarks</span>}
                        >
                            <TextArea
                                rows={3}
                                placeholder="Share your expert observations, strengths, weaknesses, and specific areas for improvement…"
                                showCount
                                maxLength={1000}
                            />
                        </Form.Item>

                        {/* Submit */}
                        <Form.Item style={{ marginBottom: 0 }}>
                            <button
                                type="submit"
                                disabled={submitting}
                                className={`
                                    w-full flex items-center justify-center gap-2 py-3.5 rounded-xl
                                    text-sm font-bold transition-all duration-200
                                    ${!submitting
                                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700 shadow-md cursor-pointer'
                                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'}
                                `}
                            >
                                <SafetyCertificateOutlined />
                                {submitting ? 'Submitting Evaluation…' : 'Submit Evaluation — Mark as Expert Review Complete'}
                            </button>
                        </Form.Item>
                    </Form>
                </div>
            </div>
        </Modal>
    );
}

// ─── Expert Dashboard (main page) ─────────────────────────────────────────────

export default function ExpertDashboard() {
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selected, setSelected] = useState(null); // proposal open in modal

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await fetchExpertProposals(1); // expert_id=1 for demo
            setProposals(data.data || []);
        } catch (err) {
            setError(err?.response?.data?.error || err.message || 'Failed to load proposals.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleSuccess = () => {
        setSelected(null);
        load();
    };

    // ── Summary counts ──────────────────────────────────────────────────────────

    const pending = proposals.filter(p => p.status === 'Under_Expert_Review').length;
    const completed = proposals.filter(p => p.eval_id).length;
    const total = proposals.length;

    // ── Table columns ───────────────────────────────────────────────────────────

    const columns = [
        {
            title: '#',
            dataIndex: 'id',
            width: 56,
            render: (id) => <span className="text-xs text-slate-400 font-mono">#{id}</span>,
        },
        {
            title: 'Proposal Title',
            dataIndex: 'title',
            render: (title, row) => (
                <div>
                    <p className="font-semibold text-slate-800 text-sm leading-snug mb-1">{title}</p>
                    <div className="flex flex-wrap gap-1">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-blue-700 font-medium">
                            {row.proposal_type}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600">
                            {row.discipline}
                        </span>
                    </div>
                </div>
            ),
        },
        {
            title: 'PI Name',
            dataIndex: 'pi_name',
            width: 140,
            render: (v) => <span className="text-sm text-slate-600">{v || '—'}</span>,
        },
        {
            title: 'Budget',
            dataIndex: 'budget_total',
            width: 120,
            render: (v) => (
                <span className="text-sm font-semibold text-emerald-700">{toINR(v)}</span>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            width: 180,
            render: (s) => (
                <Tag color={STATUS_COLOR[s] || 'default'} className="text-xs">
                    {s?.replace(/_/g, ' ')}
                </Tag>
            ),
        },
        {
            title: 'Score Summary',
            width: 200,
            render: (_, row) => {
                if (!row.eval_id) return <span className="text-xs text-slate-400 italic">Not evaluated</span>;
                const avg = ((row.innovation_score + row.feasibility_score + row.budget_score) / 3).toFixed(1);
                const rec = REC_TAG[row.final_recommendation];
                return (
                    <div className="flex flex-col gap-1">
                        <div className="flex gap-1">
                            {[
                                { label: 'I', value: row.innovation_score },
                                { label: 'F', value: row.feasibility_score },
                                { label: 'B', value: row.budget_score },
                            ].map(({ label, value }) => (
                                <Tooltip key={label} title={`${label === 'I' ? 'Innovation' : label === 'F' ? 'Feasibility' : 'Budget'}: ${value}/10`}>
                                    <span className={`w-7 h-7 rounded-md border text-[11px] font-bold flex items-center justify-center ${SCORE_BG(value)} ${SCORE_COLOR(value)}`}>
                                        {value}
                                    </span>
                                </Tooltip>
                            ))}
                            <span className="ml-1 text-xs font-bold text-slate-600 self-center">avg {avg}</span>
                        </div>
                        {rec && <Tag color={rec.color} className="text-[10px] w-fit">{rec.label}</Tag>}
                    </div>
                );
            },
        },
        {
            title: 'Action',
            width: 120,
            render: (_, row) => (
                <div className="flex flex-col gap-1">
                    <Button
                        type="primary"
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setSelected(row)}
                        className="text-xs"
                    >
                        {row.eval_id ? 'Update Eval' : 'Evaluate'}
                    </Button>
                </div>
            ),
        },
    ];

    // ── Render ──────────────────────────────────────────────────────────────────

    return (
        <div className="p-8 space-y-8 animate-fade-in-up">
            {/* Page Header */}
            <header className="flex justify-between items-end">
                <div>
                    <Text className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1 block">Expert Evaluation</Text>
                    <Title level={2} className="!mb-0 !text-slate-800 !font-black tracking-tight">Subject Expert Panel</Title>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={load}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer shadow-sm"
                    >
                        <ReloadOutlined className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                    <div className="text-right hidden sm:block border-l border-slate-200 pl-4">
                        <Text className="text-sm font-medium text-slate-400 uppercase tracking-wider">Round: <span className="text-blue-600 font-extrabold">2026-A</span></Text>
                    </div>
                </div>
            </header>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Pending Evaluation', value: pending, icon: <ClockCircleOutlined />, gradient: 'from-amber-400 to-orange-500', shadowColor: 'rgba(245,158,11,0.2)' },
                    { label: 'Evaluations Submitted', value: completed, icon: <CheckCircleFilled />, gradient: 'from-emerald-500 to-teal-500', shadowColor: 'rgba(16,185,129,0.2)' },
                    { label: 'Total Assigned', value: total, icon: <FileSearchOutlined />, gradient: 'from-blue-600 to-indigo-600', shadowColor: 'rgba(59,130,246,0.2)' },
                ].map((s) => (
                    <div key={s.label} className="glass-card premium-hover rounded-2xl p-6 relative overflow-hidden cursor-pointer h-full">
                        <div className="flex justify-between items-start z-10 relative">
                            <div className="space-y-1">
                                <Text className="text-[11px] font-black text-slate-400 uppercase tracking-wider">{s.label}</Text>
                                <h3 className="text-3xl font-black text-slate-800 tracking-tighter leading-tight">{s.value}</h3>
                            </div>
                            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${s.gradient} flex items-center justify-center text-white text-xl shadow-xl transition-transform duration-500`} style={{ boxShadow: `0 8px 24px ${s.shadowColor}` }}>
                                {s.icon}
                            </div>
                        </div>
                        <div className={`absolute -right-10 -top-10 w-32 h-32 rounded-full bg-gradient-to-br ${s.gradient} opacity-[0.03] blur-3xl pointer-events-none`}></div>
                    </div>
                ))}
            </div>

            {/* Progress bar */}
            {total > 0 && (
                <div className="glass-card rounded-2xl border-0 shadow-md p-6">
                    <div className="flex justify-between text-[11px] uppercase tracking-widest text-slate-500 mb-3 font-bold">
                        <span>Evaluation Progress</span>
                        <span className="text-blue-600">{completed}/{total} Completed</span>
                    </div>
                    <Progress
                        percent={Math.round((completed / total) * 100)}
                        strokeColor={{ '0%': '#3b82f6', '100%': '#7c3aed' }}
                        trailColor="#e2e8f0"
                        size={['100%', 10]}
                        className="m-0"
                    />
                </div>
            )}


            {/* Proposals Table */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-bold text-slate-800 flex items-center gap-2">
                        <FileSearchOutlined className="text-blue-500" />
                        Assigned Proposals
                    </h2>
                    {pending > 0 && (
                        <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold animate-pulse">
                            {pending} awaiting review
                        </span>
                    )}
                </div>

                {error && (
                    <div className="p-4">
                        <Alert
                            type="error"
                            message="Failed to load proposals"
                            description={error}
                            showIcon
                        />
                    </div>
                )}

                {!error && (
                    <Table
                        dataSource={proposals}
                        columns={columns}
                        rowKey="id"
                        loading={loading}
                        size="small"
                        locale={{
                            emptyText: (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description={
                                        <span className="text-slate-400">
                                            No proposals are assigned for expert review yet.
                                        </span>
                                    }
                                />
                            ),
                        }}
                        rowClassName={(r) =>
                            r.status === 'Under_Expert_Review' && !r.eval_id
                                ? 'bg-amber-50'
                                : ''
                        }
                        pagination={{
                            pageSize: 10,
                            showSizeChanger: false,
                            showTotal: (t) => `${t} proposals`,
                        }}
                    />
                )}
            </div>

            {/* Evaluation Modal */}
            <EvaluationModal
                proposal={selected}
                onClose={() => setSelected(null)}
                onSuccess={handleSuccess}
            />
        </div>
    );
}
