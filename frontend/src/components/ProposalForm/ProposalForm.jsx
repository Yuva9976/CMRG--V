// src/components/ProposalForm/ProposalForm.jsx
import React, { useState, useCallback, useMemo } from 'react';
import {
    Steps, Form, Input, Select, Button, Table, InputNumber,
    Upload, message, Alert, Tag, Divider, Row, Col, Tooltip,
    Card, Badge, Progress, Space, Typography, Modal, Checkbox,
} from 'antd';
import {
    FileTextOutlined, UserOutlined, DollarOutlined, UploadOutlined,
    PlusOutlined, DeleteOutlined, InboxOutlined, CheckCircleFilled,
    ExclamationCircleFilled, InfoCircleOutlined, SendOutlined,
    ArrowLeftOutlined, ArrowRightOutlined, BookOutlined,
    EyeOutlined, SafetyCertificateOutlined, FileDoneOutlined,
    PhoneOutlined, MailOutlined, BankOutlined, TeamOutlined,
} from '@ant-design/icons';
import { submitProposal } from '../../api/proposalApi';

const { TextArea } = Input;
const { Option } = Select;
const { Text, Title } = Typography;
const { Dragger } = Upload;

// ─── Constants ──────────────────────────────────────────────────────────────

const BUDGET_HEADS = [
    'Equipment', 'Manpower', 'Travel', 'Consumables',
    'Contingency', 'Overheads', 'Software', 'Publication', 'Other',
];

const DISCIPLINES = [
    'Engineering & Technology', 'Science & Mathematics',
    'Life Sciences & Biotechnology', 'Social Sciences & Humanities',
    'Medical & Health Sciences', 'Agriculture & Allied Sciences',
    'Management & Commerce', 'Arts & Design', 'Interdisciplinary',
];

const BUDGET_LIMITS = { 'Faculty-led': 4_000_000, 'Student-led': 2_000_000 };
const LAKH = 100_000;

const ACCEPTED_MIME = '.pdf,.doc,.docx,.jpg,.jpeg,.png';

const DOC_TYPES = [
    { field: 'resume', label: 'Resume / CV', hint: 'PI / Co-PI curriculum vitae' },
    { field: 'id_proof', label: 'ID Proof', hint: 'Institutional / Government ID' },
    { field: 'proposal_document', label: 'Proposal Document', hint: 'Full project proposal (PDF)' },
    { field: 'budget_justification', label: 'Budget Justification', hint: 'Detailed cost breakdown note' },
    { field: 'ethics_clearance', label: 'Ethics Clearance', hint: 'If applicable' },
    { field: 'noc', label: 'NOC', hint: 'No Objection Certificate from institution' },
    { field: 'publication', label: 'Previous Publications', hint: 'Relevant prior work' },
];

const STEP_ICONS = [
    <FileTextOutlined />, <UserOutlined />, <DollarOutlined />,
    <UploadOutlined />, <EyeOutlined />,
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toINR = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const countWords = (str = '') =>
    str.trim() === '' ? 0 : str.trim().split(/\s+/).length;

const uid = () => `row_${Math.random().toString(36).slice(2, 9)}`;

const defaultRow = () => ({ key: uid(), head: null, description: '', amount: 0 });

// ─── Sub-components ──────────────────────────────────────────────────────────

/** Editable amount cell */
const AmountCell = ({ value, onChange }) => (
    <InputNumber
        value={value}
        min={0}
        step={1000}
        style={{ width: '100%' }}
        formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
        parser={(v) => v.replace(/₹\s?|(,*)/g, '')}
        onChange={onChange}
    />
);

/** Editable description cell */
const DescCell = ({ value, onChange }) => (
    <Input placeholder="e.g. 2× Dell laptops" value={value} onChange={(e) => onChange(e.target.value)} />
);

/** Upload dragger per doc type */
const DocUploader = ({ docType, fileMap, setFileMap }) => {
    const props = {
        name: docType.field,
        accept: ACCEPTED_MIME,
        multiple: docType.field === 'publication',
        fileList: fileMap[docType.field] || [],
        beforeUpload: (file) => {
            // validate size ≤ 10 MB
            if (file.size > 10 * 1024 * 1024) {
                message.error(`${file.name} is larger than 10 MB`);
                return Upload.LIST_IGNORE;
            }
            setFileMap((prev) => ({
                ...prev,
                [docType.field]: [...(prev[docType.field] || []), file],
            }));
            return false; // prevent auto-upload
        },
        onRemove: (file) => {
            setFileMap((prev) => ({
                ...prev,
                [docType.field]: (prev[docType.field] || []).filter((f) => f.uid !== file.uid),
            }));
        },
    };

    return (
        <div className="upload-zone" style={{ marginBottom: 16 }}>
            <Dragger {...props}>
                <div className="upload-icon"><InboxOutlined /></div>
                <Text strong>{docType.label}</Text>
                <p style={{ color: 'var(--cmrg-muted)', fontSize: '0.82rem', marginTop: 4 }}>
                    {docType.hint} — PDF / Word / Image · max 10 MB
                </p>
            </Dragger>
        </div>
    );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProposalForm() {
    const [current, setCurrent] = useState(0);
    const [form] = Form.useForm();
    const [budgetRows, setBudgetRows] = useState([defaultRow()]);
    const [fileMap, setFileMap] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [declared, setDeclared] = useState(false);
    const [otpModal, setOtpModal] = useState(false);

    // Watch reactive fields
    const proposalType = Form.useWatch('type', form);
    const abstractText = Form.useWatch('abstract', form);

    const wordCount = useMemo(() => countWords(abstractText), [abstractText]);
    const budgetTotal = useMemo(
        () => budgetRows.reduce((s, r) => s + (Number(r.amount) || 0), 0),
        [budgetRows]
    );
    const maxBudget = BUDGET_LIMITS[proposalType] ?? BUDGET_LIMITS['Faculty-led'];
    const budgetOver = budgetTotal > maxBudget;
    const budgetPct = Math.min(100, Math.round((budgetTotal / maxBudget) * 100));

    // ── Budget table helpers ──────────────────────────────────────────────────

    const updateRow = useCallback((key, field, value) => {
        setBudgetRows((prev) =>
            prev.map((r) => (r.key === key ? { ...r, [field]: value } : r))
        );
    }, []);

    const addRow = () => setBudgetRows((prev) => [...prev, defaultRow()]);
    const deleteRow = (key) => setBudgetRows((prev) => prev.filter((r) => r.key !== key));

    const budgetColumns = [
        {
            title: 'Budget Head',
            dataIndex: 'head',
            width: '28%',
            render: (val, record) => (
                <Select
                    value={val}
                    placeholder="Select head"
                    style={{ width: '100%' }}
                    onChange={(v) => updateRow(record.key, 'head', v)}
                >
                    {BUDGET_HEADS.map((h) => <Option key={h} value={h}>{h}</Option>)}
                </Select>
            ),
        },
        {
            title: 'Description',
            dataIndex: 'description',
            render: (val, record) => (
                <DescCell value={val} onChange={(v) => updateRow(record.key, 'description', v)} />
            ),
        },
        {
            title: 'Amount (₹)',
            dataIndex: 'amount',
            width: '22%',
            render: (val, record) => (
                <AmountCell value={val} onChange={(v) => updateRow(record.key, 'amount', v)} />
            ),
        },
        {
            title: '',
            width: 44,
            render: (_, record) =>
                budgetRows.length > 1 ? (
                    <Tooltip title="Remove row">
                        <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => deleteRow(record.key)}
                        />
                    </Tooltip>
                ) : null,
        },
    ];

    // ── Step validation ───────────────────────────────────────────────────────

    const validateStep = async (step) => {
        // Validation now only blocks at Step 4 (final submission).
        // For earlier steps, we just return true to allow free navigation.
        return true;
    };

    const next = () => setCurrent((c) => Math.min(c + 1, 4));
    const prev = () => setCurrent((c) => Math.max(c - 1, 0));

    // ── API submission (called after OTP success) ──────────────────────────────

    const doSubmitApi = async () => {
        setSubmitting(true);
        try {
            const values = form.getFieldsValue(true);
            const fd = new FormData();

            // Proposal fields
            ['user_id', 'institution_id', 'title', 'type', 'discipline'].forEach((k) => {
                if (values[k] != null) fd.append(k, values[k]);
            });
            fd.append('abstract', values.abstract || '');

            // PI fields
            ['pi_name', 'pi_designation', 'pi_email', 'pi_phone',
                'pi_department', 'pi_experience', 'co_pi_name'].forEach((k) => {
                    if (values[k] != null) fd.append(k, values[k]);
                });

            fd.append('budget_items', JSON.stringify(
                budgetRows.map(({ head, description, amount }) => ({ head, description, amount }))
            ));

            // Files
            DOC_TYPES.forEach(({ field }) => {
                (fileMap[field] || []).forEach((f) => fd.append(field, f));
            });

            await submitProposal(fd);
            setSubmitted(true);
            message.success('Proposal submitted successfully!');
        } catch (err) {
            // Network error = backend not running
            if (!err.response) {
                message.error({
                    content: 'Cannot reach the server. Please ensure the backend is running on port 5000.',
                    duration: 6,
                });
                return;
            }
            // Business / validation error from the API
            const msg = err.response?.data?.error || err.response?.data?.message || 'Submission failed. Please try again.';
            message.error({ content: msg, duration: 6 });
        } finally {
            setSubmitting(false);
        }
    };

    // Opens the OTP modal (called from Review step)
    const openOtpModal = () => {
        if (!declared) { message.warning('Please read and accept the declaration before submitting.'); return; }
        setOtpModal(true);
    };

    // ─────────────────────────────────────────────────────────────────────────

    if (submitted) return <SuccessScreen onReset={() => { form.resetFields(); setBudgetRows([defaultRow()]); setFileMap({}); setSubmitted(false); setCurrent(0); }} />;

    const steps = [
        { title: 'Basic Details', content: <StepBasicDetails form={form} wordCount={wordCount} abstractText={abstractText} proposalType={proposalType} /> },
        { title: 'PI Details', content: <StepPIDetails /> },
        { title: 'Budget', content: <StepBudget budgetRows={budgetRows} budgetColumns={budgetColumns} budgetTotal={budgetTotal} maxBudget={maxBudget} budgetOver={budgetOver} budgetPct={budgetPct} proposalType={proposalType} addRow={addRow} /> },
        { title: 'Uploads', content: <StepUploads fileMap={fileMap} setFileMap={setFileMap} /> },
        { title: 'Review & Submit', content: <StepReview form={form} budgetRows={budgetRows} budgetTotal={budgetTotal} fileMap={fileMap} proposalType={proposalType} declared={declared} setDeclared={setDeclared} onFinalSubmit={openOtpModal} submitting={submitting} /> },
    ];

    // Step 4 is the review step — its submit button is rendered INSIDE the StepReview component itself
    // so we just show Back on the nav bar for step 4
    const isReviewStep = current === 4;

    return (
        <div className="cmrg-page">
            {/* Header */}
            <div className="cmrg-header">
                <Title level={1} style={{ margin: 0 }}>
                    <BookOutlined style={{ marginRight: 10, color: 'var(--cmrg-primary)' }} />
                    Research Proposal Submission
                </Title>
                <p>Centre for Multi-disciplinary Research Grants (CMRG)</p>
            </div>

            <div className="cmrg-card">
                {/* Steps nav */}
                <div className="cmrg-steps-header">
                    <Steps
                        current={current}
                        onChange={(c) => setCurrent(c)}
                        items={steps.map((s, i) => ({
                            title: s.title,
                            icon: STEP_ICONS[i],
                            status: i < current ? 'finish' : i === current ? 'process' : 'wait',
                        }))}
                        responsive
                    />
                </div>

                {/* Form body */}
                <Form
                    form={form}
                    layout="vertical"
                    requiredMark="optional"
                    scrollToFirstError
                >
                    <div className="cmrg-form-body">
                        {steps[current].content}
                    </div>
                </Form>

                {/* Navigation buttons — hidden on Review step (it has its own submit btn) */}
                {!isReviewStep && (
                    <div className="cmrg-nav">
                        {current > 0 ? (
                            <Button icon={<ArrowLeftOutlined />} onClick={prev} size="large">Back</Button>
                        ) : <span />}

                        <Button type="primary" icon={<ArrowRightOutlined />} iconPosition="end" onClick={next} size="large">
                            Next: {steps[current + 1].title}
                        </Button>
                    </div>
                )}
                {isReviewStep && (
                    <div className="cmrg-nav">
                        <Button icon={<ArrowLeftOutlined />} onClick={prev} size="large">Back</Button>
                        <span />
                    </div>
                )}
            </div>

            {/* OTP Modal */}
            <OTPModal
                open={otpModal}
                onClose={() => setOtpModal(false)}
                onSuccess={() => { setOtpModal(false); doSubmitApi(); }}
            />
        </div>
    );
}

// ─── Step 1: Basic Details ────────────────────────────────────────────────────

function StepBasicDetails({ form, wordCount, abstractText, proposalType }) {
    const [titleLen, setTitleLen] = useState(0);

    return (
        <>
            <div className="cmrg-section-title"><FileTextOutlined /> Proposal Information</div>

            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="user_id"
                        label="User ID"
                        rules={[{ required: true, message: 'User ID is required' }]}
                    >
                        <Input prefix={<UserOutlined />} placeholder="Your portal user ID" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item name="institution_id" label="Institution (optional)">
                        <Input placeholder="Institution ID (leave blank if unknown)" />
                    </Form.Item>
                </Col>
            </Row>

            <Form.Item
                name="title"
                label={
                    <span>
                        Proposal Title
                        <Tag color="blue" style={{ marginLeft: 8, fontSize: '0.72rem' }}>Max 300 chars</Tag>
                    </span>
                }
                rules={[
                    { required: true, message: 'Title is required' },
                    { max: 300, message: 'Title must not exceed 300 characters' },
                ]}
            >
                <Input
                    placeholder="Enter a clear, concise research title"
                    maxLength={300}
                    showCount
                    onChange={(e) => setTitleLen(e.target.value.length)}
                />
            </Form.Item>

            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="type"
                        label="Proposal Type"
                        rules={[{ required: true, message: 'Please select a proposal type' }]}
                    >
                        <Select placeholder="Select type">
                            <Option value="Faculty-led">
                                Faculty-led <Tag color="blue" style={{ marginLeft: 4 }}>Max ₹40 L</Tag>
                            </Option>
                            <Option value="Student-led">
                                Student-led <Tag color="purple" style={{ marginLeft: 4 }}>Max ₹20 L</Tag>
                            </Option>
                        </Select>
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="discipline"
                        label="Research Discipline"
                        rules={[{ required: true, message: 'Please select a discipline' }]}
                    >
                        <Select placeholder="Select discipline" showSearch>
                            {DISCIPLINES.map((d) => <Option key={d} value={d}>{d}</Option>)}
                        </Select>
                    </Form.Item>
                </Col>
            </Row>

            <Form.Item
                name="abstract"
                label={
                    <span>
                        Abstract
                        <Tooltip title="Summarise objectives, methodology, and expected outcomes">
                            <InfoCircleOutlined style={{ marginLeft: 6, color: 'var(--cmrg-muted)' }} />
                        </Tooltip>
                    </span>
                }
                rules={[
                    { required: true, message: 'Abstract is required' },
                    () => ({
                        validator(_, value) {
                            const wc = countWords(value);
                            if (!value || wc < 50) return Promise.reject('Abstract must be at least 50 words');
                            if (wc > 500) return Promise.reject('Abstract must not exceed 500 words');
                            return Promise.resolve();
                        },
                    }),
                ]}
            >
                <TextArea rows={7} placeholder="Describe the research objectives, methodology, and expected outcomes..." />
            </Form.Item>
            <div className={`word-counter ${wordCount > 500 ? 'over' : ''}`}>
                {wordCount} / 500 words {wordCount < 50 && wordCount > 0 && `(minimum 50)`}
            </div>
        </>
    );
}

// ─── Step 2: PI Details ───────────────────────────────────────────────────────

function StepPIDetails() {
    return (
        <>
            <div className="cmrg-section-title"><UserOutlined /> Principal Investigator (PI) Details</div>

            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="pi_name"
                        label="PI Full Name"
                        rules={[{ required: true, message: 'PI name is required' }]}
                    >
                        <Input prefix={<UserOutlined />} placeholder="Dr. / Prof. Full Name" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="pi_designation"
                        label="Designation"
                    >
                        <Select placeholder="Select designation">
                            {['Professor', 'Associate Professor', 'Assistant Professor', 'Research Scholar', 'Student'].map((d) =>
                                <Option key={d} value={d}>{d}</Option>
                            )}
                        </Select>
                    </Form.Item>
                </Col>
            </Row>

            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="pi_email"
                        label="Official Email"
                        rules={[
                            { required: true, message: 'Email is required' },
                            { type: 'email', message: 'Enter a valid email address' },
                        ]}
                    >
                        <Input placeholder="pi@university.ac.in" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="pi_phone"
                        label="Phone Number"
                        rules={[
                            { required: true, message: 'Phone number is required' },
                            { pattern: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit Indian mobile number' },
                        ]}
                    >
                        <Input addonBefore="+91" maxLength={10} placeholder="9XXXXXXXXX" />
                    </Form.Item>
                </Col>
            </Row>

            <Row gutter={24}>
                <Col xs={24} md={12}>
                    <Form.Item
                        name="pi_department"
                        label="Department"
                        rules={[{ required: true, message: 'Department is required' }]}
                    >
                        <Input placeholder="e.g. Computer Science & Engineering" />
                    </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                    <Form.Item name="co_pi_name" label="Co-PI Name (optional)">
                        <Input prefix={<UserOutlined />} placeholder="Co-investigator name" />
                    </Form.Item>
                </Col>
            </Row>

            <Form.Item name="pi_experience" label="Research Experience (Years)">
                <InputNumber min={0} max={50} style={{ width: '100%' }} placeholder="Years of research experience" />
            </Form.Item>
        </>
    );
}

// ─── Step 3: Budget ───────────────────────────────────────────────────────────

function StepBudget({ budgetRows, budgetColumns, budgetTotal, maxBudget, budgetOver, budgetPct, proposalType, addRow }) {
    // Derived sums computed from current rows every render
    const equipmentTotal = budgetRows
        .filter((r) => r.head === 'Equipment')
        .reduce((s, r) => s + (Number(r.amount) || 0), 0);

    const manpowerTotal = budgetRows
        .filter((r) => r.head === 'Manpower')
        .reduce((s, r) => s + (Number(r.amount) || 0), 0);

    // Faculty-led equipment cap: 40% of ₹40 L = ₹16,00,000
    const EQUIP_CAP = 1_600_000;   // ₹16 L
    const equipPct = maxBudget > 0 ? Math.min(100, Math.round((equipmentTotal / EQUIP_CAP) * 100)) : 0;
    const equipOver = proposalType === 'Faculty-led' && equipmentTotal > EQUIP_CAP;
    const manpowerPct = maxBudget > 0 ? Math.min(100, Math.round((manpowerTotal / maxBudget) * 100)) : 0;
    const hasEquipRows = budgetRows.some((r) => r.head === 'Equipment' && Number(r.amount) > 0);
    const isStudentLed = proposalType === 'Student-led';

    return (
        <>
            <div className="cmrg-section-title"><DollarOutlined /> Budget Breakdown</div>

            {/* ── Validation Cards Grid (Tailwind grid-cols-3) ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">

                {/* Card 1 – Total Budget */}
                <div className={[
                    'rounded-xl border-2 p-4 flex flex-col gap-2 transition-all duration-200',
                    budgetOver
                        ? 'border-red-400 bg-red-50'
                        : budgetPct >= 90
                            ? 'border-amber-400 bg-amber-50'
                            : 'border-blue-200 bg-blue-50',
                ].join(' ')}>
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Total Budget
                        </span>
                        <span className={[
                            'text-xs font-bold px-2 py-0.5 rounded-full',
                            budgetOver ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700',
                        ].join(' ')}>
                            Limit ₹{maxBudget / LAKH} L
                        </span>
                    </div>
                    <div className={[
                        'text-xl font-bold',
                        budgetOver ? 'text-red-600' : budgetPct >= 90 ? 'text-amber-600' : 'text-blue-700',
                    ].join(' ')}>
                        {toINR(budgetTotal)}
                    </div>
                    {/* mini progress */}
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                            className={[
                                'h-1.5 rounded-full transition-all duration-300',
                                budgetOver ? 'bg-red-500' : budgetPct >= 90 ? 'bg-amber-400' : 'bg-blue-500',
                            ].join(' ')}
                            style={{ width: `${budgetPct}%` }}
                        />
                    </div>
                    <p className="text-xs text-slate-500">{budgetPct}% of allowed limit used</p>
                </div>

                {/* Card 2 – Equipment Cost */}
                <div className={[
                    'rounded-xl border-2 p-4 flex flex-col gap-2 transition-all duration-200',
                    isStudentLed
                        ? 'border-red-400 bg-red-50'
                        : equipOver
                            ? 'border-red-400 bg-red-50'
                            : equipmentTotal > 0
                                ? 'border-violet-200 bg-violet-50'
                                : 'border-slate-200 bg-slate-50',
                ].join(' ')}>
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Equipment Cost
                        </span>
                        {!isStudentLed && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                                Max 40% · ₹16 L
                            </span>
                        )}
                        {isStudentLed && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                ✕ Not Allowed
                            </span>
                        )}
                    </div>
                    <div className={[
                        'text-xl font-bold',
                        isStudentLed || equipOver ? 'text-red-600' : 'text-violet-700',
                    ].join(' ')}>
                        {toINR(equipmentTotal)}
                    </div>
                    {!isStudentLed && (
                        <>
                            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                    className={[
                                        'h-1.5 rounded-full transition-all duration-300',
                                        equipOver ? 'bg-red-500' : 'bg-violet-500',
                                    ].join(' ')}
                                    style={{ width: `${equipPct}%` }}
                                />
                            </div>
                            <p className={`text-xs ${equipOver ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>
                                {equipOver
                                    ? `Exceeds cap by ${toINR(equipmentTotal - EQUIP_CAP)}`
                                    : `${equipPct}% of ₹16,00,000 cap`}
                            </p>
                        </>
                    )}
                </div>

                {/* Card 3 – Manpower Cost */}
                <div className={[
                    'rounded-xl border-2 p-4 flex flex-col gap-2 transition-all duration-200',
                    manpowerTotal > 0 ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50',
                ].join(' ')}>
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Manpower Cost
                        </span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            Human Resources
                        </span>
                    </div>
                    <div className="text-xl font-bold text-emerald-700">
                        {toINR(manpowerTotal)}
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                            className="h-1.5 rounded-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${manpowerPct}%` }}
                        />
                    </div>
                    <p className="text-xs text-slate-500">
                        {manpowerPct}% of total budget
                    </p>
                </div>
            </div>

            {/* ── Student-led: Equipment NOT permitted alert ── */}
            {isStudentLed && hasEquipRows && (
                <div className="
                    flex items-start gap-3 p-4 mb-5 rounded-xl
                    bg-red-50 border-2 border-red-400
                    animate-pulse
                ">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                        <span className="text-red-600 text-base font-bold">✕</span>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-red-700 mb-0.5">
                            Major Equipment NOT Permitted
                        </p>
                        <p className="text-xs text-red-600">
                            Student-led proposals may not include Equipment purchases.
                            Please remove all Equipment budget lines before proceeding.
                        </p>
                    </div>
                </div>
            )}

            {/* ── Faculty-led equipment over-cap warning ── */}
            {!isStudentLed && equipOver && (
                <div className="
                    flex items-start gap-3 p-4 mb-5 rounded-xl
                    bg-amber-50 border-2 border-amber-400
                ">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                        <span className="text-amber-600 text-base">⚠</span>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-amber-700 mb-0.5">
                            Equipment Budget Cap Exceeded
                        </p>
                        <p className="text-xs text-amber-600">
                            Faculty-led proposals are limited to ₹16,00,000 (40% of ₹40 Lakhs) for Equipment.
                            Current: {toINR(equipmentTotal)} — over by {toINR(equipmentTotal - EQUIP_CAP)}.
                        </p>
                    </div>
                </div>
            )}

            {/* ── General budget cap info ── */}
            {proposalType && !budgetOver && (
                <div className="flex items-center gap-2 px-4 py-3 mb-4 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-700">
                    <InfoCircleOutlined />
                    <span>
                        <strong>{proposalType}</strong> proposals are capped at{' '}
                        <strong>₹{maxBudget / LAKH} Lakhs</strong>.
                        {proposalType === 'Faculty-led' && ' Equipment is limited to ₹16,00,000 (40%).'}
                        {proposalType === 'Student-led' && ' Equipment purchase is NOT permitted.'}
                    </span>
                </div>
            )}

            <div className="budget-table-wrap">
                <Table
                    dataSource={budgetRows}
                    columns={budgetColumns}
                    pagination={false}
                    size="small"
                    rowKey="key"
                />
            </div>

            <Button type="dashed" icon={<PlusOutlined />} onClick={addRow} block style={{ marginBottom: 16 }}>
                Add Budget Line
            </Button>

            {/* Summary bar */}
            <div className="budget-summary">
                <div>
                    <span className="total-label">Total Budget</span>
                    <span className={`total-value ${budgetOver ? 'over' : 'under'}`} style={{ marginLeft: 12 }}>
                        {toINR(budgetTotal)}
                    </span>
                    <span className="budget-limit-tag">Limit: ₹{maxBudget / LAKH} L</span>
                </div>
                <div style={{ width: 160 }}>
                    <Progress
                        percent={budgetPct}
                        status={budgetOver ? 'exception' : budgetPct >= 90 ? 'active' : 'normal'}
                        strokeColor={budgetOver ? '#ef4444' : budgetPct >= 90 ? '#f59e0b' : '#22c55e'}
                        size="small"
                    />
                    <div style={{ fontSize: '0.75rem', color: 'var(--cmrg-muted)', textAlign: 'center' }}>
                        {budgetPct}% of limit used
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── Step 4: Uploads ──────────────────────────────────────────────────────────

function StepUploads({ fileMap, setFileMap }) {
    const totalFiles = Object.values(fileMap).reduce((s, arr) => s + arr.length, 0);

    return (
        <>
            <div className="cmrg-section-title">
                <UploadOutlined /> Supporting Documents
                {totalFiles > 0 && <Badge count={totalFiles} color="var(--cmrg-primary)" style={{ marginLeft: 8 }} />}
            </div>
            <Alert
                type="info"
                showIcon
                message="Upload relevant documents to support your proposal. All files are optional but strengthen your application."
                style={{ marginBottom: 24 }}
            />
            {DOC_TYPES.map((dt) => (
                <DocUploader key={dt.field} docType={dt} fileMap={fileMap} setFileMap={setFileMap} />
            ))}
        </>
    );
}

// ─── Success Screen ───────────────────────────────────────────────────────────

function SuccessScreen({ onReset }) {
    return (
        <div className="cmrg-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Card
                style={{
                    maxWidth: 520, textAlign: 'center', borderRadius: 'var(--radius)',
                    boxShadow: 'var(--shadow-lg)', padding: '24px 16px',
                }}
            >
                <CheckCircleFilled style={{ fontSize: 64, color: 'var(--cmrg-success)', marginBottom: 16 }} />
                <Title level={2}>Proposal Submitted!</Title>
                <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
                    Your research proposal has been received and is under review. You will be notified by email once it is processed.
                </Text>
                <Space direction="vertical" style={{ width: '100%' }}>
                    <Button type="primary" block size="large" onClick={onReset}>
                        Submit Another Proposal
                    </Button>
                </Space>
            </Card>
        </div>
    );
}

// ─── Step 5: Review & Submit ──────────────────────────────────────────────────

function ReviewField({ label, value, span = 1 }) {
    return (
        <div className={`flex flex-col gap-1 ${span === 2 ? 'col-span-2' : ''}`}>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</span>
            <span className="text-sm text-slate-800 font-medium break-words leading-relaxed">
                {value || <span className="text-slate-400 italic">Not provided</span>}
            </span>
        </div>
    );
}

function ReviewSection({ title, icon, children, color = 'blue' }) {
    const colorMap = {
        blue: { border: 'border-blue-200', bg: 'bg-blue-50', icon: 'text-blue-600', badge: 'bg-blue-100 text-blue-700' },
        violet: { border: 'border-violet-200', bg: 'bg-violet-50', icon: 'text-violet-600', badge: 'bg-violet-100 text-violet-700' },
        emerald: { border: 'border-emerald-200', bg: 'bg-emerald-50', icon: 'text-emerald-600', badge: 'bg-emerald-100 text-emerald-700' },
        amber: { border: 'border-amber-200', bg: 'bg-amber-50', icon: 'text-amber-600', badge: 'bg-amber-100 text-amber-700' },
    };
    const c = colorMap[color];
    return (
        <div className={`rounded-xl border ${c.border} overflow-hidden mb-4`}>
            {/* Header */}
            <div className={`flex items-center gap-2 px-4 py-2.5 ${c.bg} border-b ${c.border}`}>
                <span className={`text-base ${c.icon}`}>{icon}</span>
                <span className="text-sm font-bold text-slate-700">{title}</span>
            </div>
            {/* Grid body */}
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 bg-white">
                {children}
            </div>
        </div>
    );
}

function StepReview({ form, budgetRows, budgetTotal, fileMap, proposalType, declared, setDeclared, onFinalSubmit, submitting }) {
    const v = form.getFieldsValue(true);
    const totalFiles = Object.values(fileMap).reduce((s, arr) => s + arr.length, 0);
    const budgetValid = budgetRows.filter(r => r.head && Number(r.amount) > 0);

    return (
        <div className="space-y-1">
            <div className="flex items-center gap-2 mb-5">
                <FileDoneOutlined className="text-xl text-blue-600" />
                <div>
                    <h2 className="text-base font-bold text-slate-800 mb-0">Final Review</h2>
                    <p className="text-xs text-slate-500">Please review all information carefully before submitting.</p>
                </div>
            </div>

            {/* ── Section 1: Proposal Info ── */}
            <ReviewSection title="1. Proposal Information" icon={<FileTextOutlined />} color="blue">
                <ReviewField label="Proposal Title" value={v.title} span={2} />
                <ReviewField label="Proposal Type" value={v.type} />
                <ReviewField label="Research Discipline" value={v.discipline} />
                <ReviewField label="User ID" value={v.user_id} />
                <ReviewField label="Institution ID" value={v.institution_id} />
            </ReviewSection>

            {/* ── Section 2: Abstract ── */}
            <ReviewSection title="2. Abstract" icon={<FileTextOutlined />} color="blue">
                <div className="col-span-2 sm:col-span-3">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 block mb-1">Abstract</span>
                    <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-200 max-h-32 overflow-y-auto">
                        {v.abstract || <span className="text-slate-400 italic">Not provided</span>}
                    </p>
                </div>
            </ReviewSection>

            {/* ── Sections 3–8: PI Details ── */}
            <ReviewSection title="3–8. Principal Investigator Details" icon={<UserOutlined />} color="violet">
                <ReviewField label="PI Full Name" value={v.pi_name} />
                <ReviewField label="Designation" value={v.pi_designation} />
                <ReviewField label="Department" value={v.pi_department} />
                <ReviewField label="Official Email" value={v.pi_email} />
                <ReviewField label="Phone (+91)" value={v.pi_phone} />
                <ReviewField label="Research Experience" value={v.pi_experience ? `${v.pi_experience} years` : undefined} />
                <ReviewField label="Co-PI Name" value={v.co_pi_name} />
            </ReviewSection>

            {/* ── Section 9: Budget ── */}
            <ReviewSection title="9. Budget Breakdown" icon={<DollarOutlined />} color="emerald">
                <div className="col-span-2 sm:col-span-3 overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr className="bg-slate-50">
                                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">#</th>
                                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">Budget Head</th>
                                <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">Description</th>
                                <th className="text-right px-3 py-2 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {budgetValid.length > 0 ? budgetValid.map((r, i) => (
                                <tr key={r.key} className="border-b border-slate-100 hover:bg-slate-50">
                                    <td className="px-3 py-2 text-slate-400 text-xs">{i + 1}</td>
                                    <td className="px-3 py-2">
                                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">{r.head}</span>
                                    </td>
                                    <td className="px-3 py-2 text-slate-600">{r.description || '—'}</td>
                                    <td className="px-3 py-2 text-right font-semibold text-slate-800">{toINR(r.amount)}</td>
                                </tr>
                            )) : (
                                <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400 italic text-sm">No budget lines added</td></tr>
                            )}
                        </tbody>
                        <tfoot>
                            <tr className="bg-emerald-50">
                                <td colSpan={3} className="px-3 py-2.5 text-sm font-bold text-emerald-700 text-right">Total Budget</td>
                                <td className="px-3 py-2.5 text-right font-bold text-emerald-700 text-base">{toINR(budgetTotal)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </ReviewSection>

            {/* ── Section 10: Uploads ── */}
            <ReviewSection title="10. Uploaded Documents" icon={<UploadOutlined />} color="amber">
                {DOC_TYPES.map((dt) => {
                    const files = fileMap[dt.field] || [];
                    return (
                        <div key={dt.field} className="flex flex-col gap-0.5">
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{dt.label}</span>
                            {files.length > 0 ? (
                                files.map(f => (
                                    <span key={f.uid} className="text-xs text-amber-700 font-medium flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                                        {f.name}
                                    </span>
                                ))
                            ) : (
                                <span className="text-xs text-slate-400 italic">Not uploaded</span>
                            )}
                        </div>
                    );
                })}
            </ReviewSection>

            {/* ── Section 11: Summary Stats ── */}
            <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                    { label: 'Proposal Type', value: proposalType || '—', color: 'bg-blue-600' },
                    { label: 'Total Budget', value: toINR(budgetTotal), color: 'bg-emerald-600' },
                    { label: 'Files Uploaded', value: `${totalFiles} file${totalFiles !== 1 ? 's' : ''}`, color: 'bg-amber-500' },
                ].map((s) => (
                    <div key={s.label} className="rounded-xl bg-slate-900 text-white p-4 flex flex-col gap-1">
                        <span className="text-[10px] uppercase tracking-widest text-slate-400">{s.label}</span>
                        <span className={`text-sm font-bold ${s.color === 'bg-blue-600' ? 'text-blue-300' : s.color === 'bg-emerald-600' ? 'text-emerald-300' : 'text-amber-300'}`}>{s.value}</span>
                    </div>
                ))}
            </div>

            {/* ── Declaration ── */}
            <div className={`rounded-xl border-2 p-5 mb-5 transition-all duration-200 ${declared ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">11. Declaration</p>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    I, the undersigned Principal Investigator, hereby declare that the information furnished in this application is true and correct
                    to the best of my knowledge. I undertake to abide by the rules and regulations of the Centre for Multi-disciplinary Research
                    Grants (CMRG), Government of Tamil Nadu. I also confirm that the research project has not been funded by any other agency
                    and no duplicate application has been submitted.
                </p>
                {/* Tailwind flex + space-x-2 declaration checkbox */}
                <label className="flex items-start space-x-2 cursor-pointer group">
                    <div className="flex-shrink-0 mt-0.5">
                        <input
                            type="checkbox"
                            checked={declared}
                            onChange={(e) => setDeclared(e.target.checked)}
                            className="w-4 h-4 accent-blue-600 cursor-pointer"
                        />
                    </div>
                    <span className={`text-sm font-medium select-none transition-colors ${declared ? 'text-blue-700' : 'text-slate-600 group-hover:text-slate-800'}`}>
                        I have read and agree to the above declaration. I confirm all information is accurate and complete.
                    </span>
                </label>
            </div>

            {/* ── Final Submit button ── */}
            <div className="flex justify-center">
                <button
                    onClick={onFinalSubmit}
                    disabled={!declared || submitting}
                    className={`
                        flex items-center gap-2 px-8 py-3.5 rounded-xl text-base font-bold
                        transition-all duration-200 shadow-lg
                        ${declared && !submitting
                            ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700 hover:shadow-xl cursor-pointer'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                        }
                    `}
                >
                    <SafetyCertificateOutlined />
                    {submitting ? 'Submitting…' : 'Final Submit (OTP Verification)'}
                </button>
            </div>
        </div>
    );
}

// ─── OTP Modal ────────────────────────────────────────────────────────────────

const SIMULATED_OTP = '123456'; // change to real OTP logic for production

function OTPModal({ open, onClose, onSuccess }) {
    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [verifying, setVerify] = useState(false);
    const [sent, setSent] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    // Start cooldown on open
    React.useEffect(() => {
        if (open) { setSent(true); startCooldown(); setOtp(''); setError(''); }
    }, [open]);

    const startCooldown = () => {
        setCooldown(30);
        const t = setInterval(() => {
            setCooldown((c) => { if (c <= 1) { clearInterval(t); return 0; } return c - 1; });
        }, 1000);
    };

    const handleVerify = () => {
        if (otp.length !== 6) { setError('Please enter the 6-digit OTP.'); return; }
        setVerify(true);
        setTimeout(() => {
            setVerify(false);
            if (otp === SIMULATED_OTP) {
                message.success('OTP verified successfully!');
                onSuccess();
            } else {
                setError('Incorrect OTP. Please try again. (Hint: 123456)');
            }
        }, 900);
    };

    const handleResend = () => {
        setSent(true);
        setOtp('');
        setError('');
        message.info('OTP resent to your registered email.');
        startCooldown();
    };

    return (
        <Modal
            open={open}
            onCancel={onClose}
            footer={null}
            centered
            width={420}
            closable={!verifying}
            maskClosable={false}
        >
            <div className="text-center px-2 py-4">
                {/* Icon */}
                <div className="w-16 h-16 rounded-full bg-blue-50 border-2 border-blue-200 flex items-center justify-center mx-auto mb-4">
                    <SafetyCertificateOutlined className="text-3xl text-blue-600" />
                </div>

                <h3 className="text-lg font-bold text-slate-800 mb-1">OTP Verification</h3>
                <p className="text-sm text-slate-500 mb-5">
                    A 6-digit verification code has been sent to your registered email address.
                    <br />
                    <span className="text-xs text-slate-400">(Simulation: use code <strong className="text-blue-600">123456</strong>)</span>
                </p>

                {/* OTP input boxes */}
                <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                        <input
                            key={i}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={otp[i] || ''}
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/, '');
                                const arr = otp.split('');
                                arr[i] = val;
                                const next = arr.join('').slice(0, 6);
                                setOtp(next);
                                setError('');
                                // Auto-advance focus
                                if (val && i < 5) {
                                    const nextInput = document.getElementById(`otp-box-${i + 1}`);
                                    if (nextInput) nextInput.focus();
                                }
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Backspace' && !otp[i] && i > 0) {
                                    document.getElementById(`otp-box-${i - 1}`)?.focus();
                                }
                            }}
                            id={`otp-box-${i}`}
                            className={`
                                w-11 h-12 text-center text-xl font-bold rounded-lg border-2 outline-none
                                transition-all duration-150
                                ${otp[i] ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 bg-slate-50 text-slate-800'}
                                focus:border-blue-500 focus:bg-blue-50
                                ${error ? 'border-red-400 shake' : ''}
                            `}
                        />
                    ))}
                </div>

                {/* Error */}
                {error && <p className="text-xs text-red-600 mt-1 mb-2">{error}</p>}

                {/* Resend */}
                <p className="text-xs text-slate-500 mt-3 mb-5">
                    {cooldown > 0 ? (
                        <>Resend OTP in <span className="font-semibold text-blue-600">{cooldown}s</span></>
                    ) : (
                        <button onClick={handleResend} className="text-blue-600 font-semibold hover:underline cursor-pointer bg-transparent border-none">
                            Resend OTP
                        </button>
                    )}
                </p>

                {/* Verify button */}
                <button
                    onClick={handleVerify}
                    disabled={otp.length !== 6 || verifying}
                    className={`
                        w-full py-3 rounded-xl text-sm font-bold transition-all duration-200
                        ${otp.length === 6 && !verifying
                            ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700 shadow-md cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }
                    `}
                >
                    {verifying ? 'Verifying…' : 'Verify & Submit'}
                </button>
            </div>
        </Modal>
    );
}
