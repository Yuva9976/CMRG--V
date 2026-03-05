// src/components/AdminDashboard/AdminDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
    Table, Tag, Button, Select, Space, Typography, Input,
    Modal, Drawer, Badge, Tooltip, Popconfirm, Divider,
    message, Alert, Empty, Spin, Row, Col, Statistic,
    Card, Dropdown, Menu,
} from 'antd';
import {
    EyeOutlined, FilePdfOutlined, CheckCircleOutlined, CloseCircleOutlined,
    ReloadOutlined, SearchOutlined, FilterOutlined, DownloadOutlined,
    ExclamationCircleOutlined, ClockCircleOutlined, FileTextOutlined,
    UserOutlined, DollarOutlined, TeamOutlined, ArrowLeftOutlined,
    CaretDownOutlined, FormOutlined,
} from '@ant-design/icons';
import { fetchProposals, updateStatus, fetchDocuments } from '../../api/adminApi';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Search } = Input;

// ─── Constants ───────────────────────────────────────────────────────────────

const STATUS_META = {
    Draft: { color: 'default', label: 'Draft', icon: <FileTextOutlined /> },
    Submitted: { color: 'blue', label: 'Submitted', icon: <ClockCircleOutlined /> },
    Under_Scrutiny: { color: 'orange', label: 'Under Scrutiny', icon: <SearchOutlined /> },
    Under_Expert_Review: { color: 'purple', label: 'Expert Review', icon: <TeamOutlined /> },
    Approved: { color: 'success', label: 'Approved', icon: <CheckCircleOutlined /> },
    Rejected: { color: 'error', label: 'Rejected', icon: <CloseCircleOutlined /> },
    Return_for_Correction: { color: 'warning', label: 'Return for Correction', icon: <ExclamationCircleOutlined /> },
};

// Actions available per current status
const STATUS_ACTIONS = {
    Submitted: ['Under_Scrutiny'],
    Under_Scrutiny: ['Approved', 'Return_for_Correction'],
    Under_Expert_Review: ['Approved', 'Return_for_Correction'],
    Return_for_Correction: ['Submitted'],
};

const ACTION_META = {
    Approved: { label: 'Approve', danger: false, icon: <CheckCircleOutlined /> },
    Return_for_Correction: { label: 'Return for Correction', danger: true, icon: <FormOutlined /> },
    Under_Scrutiny: { label: 'Move to Scrutiny', danger: false, icon: <SearchOutlined /> },
    Submitted: { label: 'Allow Re-submission', danger: false, icon: <ReloadOutlined /> },
};

const toINR = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

// ─── Status Tag ──────────────────────────────────────────────────────────────

const StatusTag = ({ status }) => {
    const meta = STATUS_META[status] || { color: 'default', label: status };
    return <Tag color={meta.color} icon={meta.icon}>{meta.label}</Tag>;
};

// ─── Remarks Modal ───────────────────────────────────────────────────────────

function RemarksModal({ open, targetStatus, onConfirm, onCancel, loading }) {
    const [remarks, setRemarks] = useState('');
    const meta = ACTION_META[targetStatus] || {};
    const needRemarks = targetStatus === 'Return_for_Correction';

    useEffect(() => { if (open) setRemarks(''); }, [open]);

    return (
        <Modal
            open={open}
            title={
                <Space>
                    {meta.icon}
                    <span>{meta.label}</span>
                </Space>
            }
            okText={meta.label}
            okButtonProps={{ danger: meta.danger, loading, disabled: needRemarks && !remarks.trim() }}
            cancelButtonProps={{ disabled: loading }}
            onOk={() => onConfirm(remarks)}
            onCancel={onCancel}
            destroyOnHide
        >
            {needRemarks && (
                <>
                    <Alert
                        type="warning"
                        showIcon
                        message="Corrections Required"
                        description="Please clearly state what needs to be corrected. This message will be visible to the PI."
                        style={{ marginBottom: 16 }}
                    />
                    <Input.TextArea
                        rows={4}
                        placeholder="Describe the required corrections..."
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        maxLength={1000}
                        showCount
                    />
                </>
            )}
            {!needRemarks && (
                <Input.TextArea
                    rows={3}
                    placeholder="Optional remarks (visible to PI)..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    maxLength={500}
                    showCount
                />
            )}
        </Modal>
    );
}

// ─── Documents Drawer ─────────────────────────────────────────────────────────

function DocumentsDrawer({ open, proposalId, proposalTitle, onClose }) {
    const [docs, setDocs] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!open || !proposalId) return;
        setLoading(true);
        fetchDocuments(proposalId)
            .then((r) => setDocs(r.data.documents || []))
            .catch(() => message.error('Failed to load documents'))
            .finally(() => setLoading(false));
    }, [open, proposalId]);

    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    const docColumns = [
        { title: 'Type', dataIndex: 'doc_type', width: 200, render: (t) => <Tag color="blue">{t.replace(/_/g, ' ')}</Tag> },
        { title: 'File Name', dataIndex: 'original_name', ellipsis: true },
        { title: 'Size', dataIndex: 'file_size_kb', width: 90, render: (s) => s ? `${s} KB` : '—' },
        {
            title: 'Actions', width: 100,
            render: (_, row) => {
                const url = `${baseUrl}/uploads/${row.file_path.split(/[\\/]/).slice(-2).join('/')}`;
                return (
                    <Space>
                        <Tooltip title="View (PDF)">
                            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => window.open(url, '_blank')} />
                        </Tooltip>
                        <Tooltip title="Download">
                            <Button type="link" size="small" icon={<DownloadOutlined />} href={url} download={row.original_name} />
                        </Tooltip>
                    </Space>
                );
            },
        },
    ];

    return (
        <Drawer
            open={open}
            title={
                <Space>
                    <FilePdfOutlined style={{ color: '#1a56db' }} />
                    <span style={{ fontSize: '0.95rem' }}>{proposalTitle || `Proposal #${proposalId}`}</span>
                </Space>
            }
            width={620}
            onClose={onClose}
            styles={{ body: { padding: 0 } }}
        >
            <Spin spinning={loading}>
                {docs.length === 0 && !loading
                    ? <Empty description="No documents uploaded" style={{ marginTop: 80 }} />
                    : (
                        <Table
                            dataSource={docs}
                            columns={docColumns}
                            rowKey="id"
                            pagination={false}
                            size="small"
                            style={{ margin: 0 }}
                        />
                    )
                }
            </Spin>
        </Drawer>
    );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
    const [filters, setFilters] = useState({ status: '', type: '', search: '' });

    const [docsDrawer, setDocsDrawer] = useState({ open: false, id: null, title: '' });
    const [remarksModal, setRemarksModal] = useState({ open: false, id: null, targetStatus: null, loading: false });

    // ── Stats summary (derived from loaded page) ────────────────────────────────
    const stats = {
        total: pagination.total,
        submitted: proposals.filter((p) => p.status === 'Submitted').length,
        scrutiny: proposals.filter((p) => p.status === 'Under_Scrutiny').length,
        correction: proposals.filter((p) => p.status === 'Return_for_Correction').length,
    };

    // ── Fetch proposals ──────────────────────────────────────────────────────────
    const load = useCallback(async (page = 1, pageSize = 20) => {
        setLoading(true);
        try {
            const params = { page, limit: pageSize };
            if (filters.status) params.status = filters.status;
            if (filters.type) params.type = filters.type;

            const { data } = await fetchProposals(params);
            let rows = data.proposals || [];

            // Client-side search filter on PI name / title
            if (filters.search.trim()) {
                const q = filters.search.toLowerCase();
                rows = rows.filter(
                    (r) =>
                        r.title?.toLowerCase().includes(q) ||
                        r.user_name?.toLowerCase().includes(q) ||
                        String(r.id).includes(q)
                );
            }

            setProposals(rows);
            setPagination((prev) => ({
                ...prev,
                current: data.pagination?.page || page,
                pageSize: data.pagination?.limit || pageSize,
                total: data.pagination?.total || rows.length,
            }));
        } catch {
            message.error('Failed to fetch proposals. Is the backend running?');
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { load(1, pagination.pageSize); }, [filters]);

    // ── Status update ────────────────────────────────────────────────────────────
    const handleStatusAction = (record, targetStatus) => {
        setRemarksModal({ open: true, id: record.id, targetStatus, loading: false });
    };

    const confirmStatusUpdate = async (remarks) => {
        const { id, targetStatus } = remarksModal;
        setRemarksModal((m) => ({ ...m, loading: true }));
        try {
            await updateStatus(id, targetStatus, remarks);
            message.success(
                `Proposal #${id} → ${STATUS_META[targetStatus]?.label || targetStatus}`
            );
            setRemarksModal({ open: false, id: null, targetStatus: null, loading: false });
            load(pagination.current, pagination.pageSize);
        } catch (err) {
            const msg = err?.response?.data?.error || 'Status update failed';
            message.error(msg);
            setRemarksModal((m) => ({ ...m, loading: false }));
        }
    };

    // ── Columns ──────────────────────────────────────────────────────────────────
    const columns = [
        {
            title: 'Proposal ID',
            dataIndex: 'id',
            width: 100,
            sorter: (a, b) => a.id - b.id,
            render: (id) => <Text strong style={{ color: '#1a56db' }}>#{id}</Text>,
        },
        {
            title: 'PI Name',
            dataIndex: 'user_name',
            ellipsis: true,
            render: (name, row) => (
                <Space direction="vertical" size={0}>
                    <Text strong><UserOutlined style={{ marginRight: 6, color: '#64748b' }} />{name || '—'}</Text>
                    <Text type="secondary" style={{ fontSize: '0.78rem' }}>{row.user_email || ''}</Text>
                </Space>
            ),
        },
        {
            title: 'Title',
            dataIndex: 'title',
            ellipsis: true,
            render: (title, row) => (
                <Space direction="vertical" size={0}>
                    <Tooltip title={title}><Text ellipsis style={{ maxWidth: 240 }}>{title}</Text></Tooltip>
                    <Text type="secondary" style={{ fontSize: '0.78rem' }}>{row.discipline}</Text>
                </Space>
            ),
        },
        {
            title: 'Project Type',
            dataIndex: 'type',
            width: 140,
            filters: [{ text: 'Faculty-led', value: 'Faculty-led' }, { text: 'Student-led', value: 'Student-led' }],
            render: (type) => (
                <Tag color={type === 'Faculty-led' ? 'blue' : 'purple'} style={{ borderRadius: 20 }}>
                    {type}
                </Tag>
            ),
        },
        {
            title: 'Budget',
            dataIndex: 'budget_total',
            width: 130,
            sorter: (a, b) => a.budget_total - b.budget_total,
            render: (amount) => (
                <Text strong style={{ color: '#1e293b' }}>{toINR(amount)}</Text>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            width: 170,
            render: (status) => <StatusTag status={status} />,
        },
        {
            title: 'Submitted',
            dataIndex: 'submitted_at',
            width: 120,
            sorter: (a, b) => new Date(a.submitted_at) - new Date(b.submitted_at),
            render: (date) =>
                date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }) : '—',
        },
        {
            title: 'Docs',
            width: 60,
            align: 'center',
            render: (_, row) => (
                <Badge count={row.document_count || 0} size="small" showZero color="#94a3b8">
                    <Button
                        type="text"
                        size="small"
                        icon={<FilePdfOutlined style={{ color: '#1a56db' }} />}
                        onClick={() => setDocsDrawer({ open: true, id: row.id, title: row.title })}
                    />
                </Badge>
            ),
        },
        {
            title: 'Action',
            width: 180,
            fixed: 'right',
            render: (_, record) => {
                const actions = STATUS_ACTIONS[record.status] || [];
                if (!actions.length) return <Text type="secondary" style={{ fontSize: '0.8rem' }}>No actions</Text>;

                // If single action — single button; if multiple — dropdown
                if (actions.length === 1) {
                    const a = actions[0];
                    const m = ACTION_META[a] || {};
                    return (
                        <Button
                            size="small"
                            type="primary"
                            danger={m.danger}
                            icon={m.icon}
                            onClick={() => handleStatusAction(record, a)}
                            style={!m.danger ? { background: '#1a56db', border: 'none' } : {}}
                        >
                            {m.label}
                        </Button>
                    );
                }

                const menuItems = actions.map((a) => {
                    const m = ACTION_META[a] || {};
                    return {
                        key: a,
                        label: m.label,
                        icon: m.icon,
                        danger: m.danger,
                        onClick: () => handleStatusAction(record, a),
                    };
                });

                return (
                    <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                        <Button size="small" type="primary" style={{ background: '#1a56db', border: 'none' }}>
                            Actions <CaretDownOutlined />
                        </Button>
                    </Dropdown>
                );
            },
        },
    ];

    // ── Render ────────────────────────────────────────────────────────────────────
    return (
        <div className="admin-page">
            {/* ── Header ── */}
            <div className="admin-header">
                <div>
                    <Title level={2} style={{ margin: 0, color: '#fff' }}>Admin Dashboard</Title>
                    <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.9rem' }}>
                        Research Proposal Scrutiny Queue — CMRG
                    </Text>
                </div>
                <Button
                    icon={<ReloadOutlined />}
                    onClick={() => load(1, pagination.pageSize)}
                    loading={loading}
                    style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff' }}
                >
                    Refresh
                </Button>
            </div>

            {/* ── Stats cards ── */}
            <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
                {[
                    { label: 'Total in Queue', value: stats.total, icon: <FileTextOutlined />, gradient: 'from-blue-600 to-indigo-600', shadowColor: 'rgba(59,130,246,0.4)' },
                    { label: 'Newly Submitted', value: stats.submitted, icon: <ClockCircleOutlined />, gradient: 'from-amber-400 to-orange-500', shadowColor: 'rgba(245,158,11,0.4)' },
                    { label: 'Under Scrutiny', value: stats.scrutiny, icon: <SearchOutlined />, gradient: 'from-purple-500 to-indigo-500', shadowColor: 'rgba(168,85,247,0.4)' },
                    { label: 'Awaiting Correction', value: stats.correction, icon: <ExclamationCircleOutlined />, gradient: 'from-rose-500 to-red-600', shadowColor: 'rgba(239,68,68,0.4)' },
                ].map((s) => (
                    <Col xs={12} lg={6} key={s.label}>
                        <div className="bg-white rounded-2xl p-6 relative overflow-hidden shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 group hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                            <div className="flex justify-between items-start z-10 relative">
                                <div>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{s.label}</p>
                                    <h3 className="text-3xl font-black text-slate-800 tracking-tight">{s.value}</h3>
                                </div>
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center text-white text-xl shadow-lg -rotate-3 group-hover:rotate-0 group-hover:scale-110 transition-transform duration-300`} style={{ boxShadow: `0 8px 16px ${s.shadowColor}` }}>
                                    {s.icon}
                                </div>
                            </div>
                            <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-gradient-to-br ${s.gradient} opacity-5 group-hover:scale-[2.5] transition-transform duration-700 ease-out`}></div>
                        </div>
                    </Col>
                ))}
            </Row>

            {/* ── Filters bar ── */}
            <div className="admin-filters">
                <Search
                    placeholder="Search by PI name, title or ID..."
                    allowClear
                    style={{ width: 280 }}
                    onSearch={(v) => setFilters((f) => ({ ...f, search: v }))}
                    onChange={(e) => !e.target.value && setFilters((f) => ({ ...f, search: '' }))}
                />
                <Select
                    placeholder={<><FilterOutlined /> Filter Status</>}
                    allowClear
                    style={{ width: 210 }}
                    value={filters.status || undefined}
                    onChange={(v) => setFilters((f) => ({ ...f, status: v || '' }))}
                >
                    {Object.entries(STATUS_META).filter(([k]) => k !== 'Draft').map(([key, meta]) => (
                        <Option key={key} value={key}><Tag color={meta.color}>{meta.label}</Tag></Option>
                    ))}
                </Select>
                <Select
                    placeholder={<><FilterOutlined /> Proposal Type</>}
                    allowClear
                    style={{ width: 170 }}
                    value={filters.type || undefined}
                    onChange={(v) => setFilters((f) => ({ ...f, type: v || '' }))}
                >
                    <Option value="Faculty-led"><Tag color="blue">Faculty-led</Tag></Option>
                    <Option value="Student-led"><Tag color="purple">Student-led</Tag></Option>
                </Select>
            </div>

            {/* ── Table ── */}
            <div className="admin-table-wrap">
                <Table
                    dataSource={proposals}
                    columns={columns}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 1200 }}
                    size="small"
                    pagination={{
                        current: pagination.current,
                        pageSize: pagination.pageSize,
                        total: pagination.total,
                        showSizeChanger: true,
                        showTotal: (total, [s, e]) => `${s}–${e} of ${total} proposals`,
                        pageSizeOptions: [10, 20, 50],
                        onChange: (page, pageSize) => {
                            setPagination((p) => ({ ...p, current: page, pageSize }));
                            load(page, pageSize);
                        },
                    }}
                    locale={{ emptyText: <Empty description="No proposals found" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
                    rowClassName={(row) =>
                        row.status === 'Return_for_Correction' ? 'row-correction' : ''
                    }
                />
            </div>

            {/* ── Documents Drawer ── */}
            <DocumentsDrawer
                open={docsDrawer.open}
                proposalId={docsDrawer.id}
                proposalTitle={docsDrawer.title}
                onClose={() => setDocsDrawer({ open: false, id: null, title: '' })}
            />

            {/* ── Remarks / confirm modal ── */}
            <RemarksModal
                open={remarksModal.open}
                targetStatus={remarksModal.targetStatus}
                loading={remarksModal.loading}
                onConfirm={confirmStatusUpdate}
                onCancel={() => setRemarksModal({ open: false, id: null, targetStatus: null, loading: false })}
            />
        </div>
    );
}
