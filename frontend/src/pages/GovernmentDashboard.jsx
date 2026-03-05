import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Tag, Input, Upload, message, notification, Select, Typography } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, FilePdfOutlined, CloudUploadOutlined } from '@ant-design/icons';
import { fetchGovernmentProposals, makeFinalDecision } from '../api/governmentApi';

const { TextArea } = Input;
const { Title, Text } = Typography;
const { Option } = Select;

const GovernmentDashboard = () => {
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modal State
    const [isDecisionModalVisible, setIsDecisionModalVisible] = useState(false);
    const [selectedProposal, setSelectedProposal] = useState(null);
    const [decision, setDecision] = useState(null);
    const [comments, setComments] = useState('');
    const [fileList, setFileList] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        loadProposals();
    }, []);

    const loadProposals = async () => {
        try {
            setLoading(true);
            const res = await fetchGovernmentProposals();
            if (res.success) {
                setProposals(res.data);
            } else {
                notification.error({ message: 'Error', description: res.error });
            }
        } catch (err) {
            notification.error({ message: 'Network Error', description: 'Failed to fetch proposals for government review.' });
        } finally {
            setLoading(false);
        }
    };

    // ─── Decision Logic ────────────────────────────────────────────────────────
    const openDecisionModal = (record) => {
        setSelectedProposal(record);
        setDecision(null);
        setComments('');
        setFileList([]);
        setIsDecisionModalVisible(true);
    };

    const handleDecisionSubmit = async () => {
        if (!decision) {
            notification.warning({ message: 'Validation', description: 'Please select a decision (Approve or Reject).' });
            return;
        }
        if (decision === 'Approve' && fileList.length === 0) {
            notification.warning({ message: 'Validation', description: 'A Sanction Order PDF is required for Approval.' });
            return;
        }

        setIsSubmitting(true);
        const formData = new FormData();
        formData.append('decision', decision);
        formData.append('comments', comments);

        if (decision === 'Approve' && fileList.length > 0) {
            formData.append('sanction_order_pdf', fileList[0]);
        }

        try {
            const res = await makeFinalDecision(selectedProposal.id, formData);
            if (res.success) {
                notification.success({
                    message: `Proposal ${decision}d`,
                    description: `The proposal has been updated successfully.`
                });
                setIsDecisionModalVisible(false);
                loadProposals();
            } else {
                notification.error({ message: 'Error', description: res.error });
            }
        } catch (err) {
            notification.error({ message: 'Network Error', description: 'Failed to save final decision.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const uploadProps = {
        onRemove: () => setFileList([]),
        beforeUpload: (file) => {
            const isPDF = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
            if (!isPDF) {
                message.error('You can only upload PDF files!');
                return Upload.LIST_IGNORE;
            }
            setFileList([file]);
            return false; // Prevent auto-upload
        },
        fileList,
        maxCount: 1,
    };

    // ─── Table Components ──────────────────────────────────────────────────────
    const columns = [
        { title: 'Prop. ID', dataIndex: 'id', key: 'id', width: 90 },
        { title: 'Project Title', dataIndex: 'title', key: 'title', ellipsis: true },
        { title: 'PI Name', dataIndex: 'pi_name', key: 'pi_name' },
        { title: 'Type', dataIndex: 'proposal_type', key: 'proposal_type', width: 120 },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                let color = 'default';
                if (status === 'Screening_Complete') color = 'blue';
                else if (status === 'Ongoing' || status === 'Approved') color = 'green';
                else if (status === 'Rejected') color = 'red';
                return <Tag color={color} className="font-semibold px-2 py-1">{status.replace(/_/g, ' ')}</Tag>;
            }
        },
        {
            title: 'Action',
            key: 'action',
            render: (_, record) => {
                if (record.status !== 'Screening_Complete') {
                    if (record.sanction_order_url) {
                        return (
                            <Button type="link" icon={<FilePdfOutlined />} href={`http://localhost:5000${record.sanction_order_url}`} target="_blank">
                                View Sanction Order
                            </Button>
                        );
                    }
                    return <span className="text-gray-400">Processed</span>;
                }
                return (
                    <Button
                        type="primary"
                        icon={<CheckCircleOutlined />}
                        onClick={() => openDecisionModal(record)}
                        className="bg-slate-800 hover:bg-slate-700"
                    >
                        Final Decision
                    </Button>
                );
            }
        }
    ];

    // Expanded Row to show detailed scores
    const expandedRowRender = (record) => {
        return (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg m-2 shadow-inner">
                <h4 className="text-sm font-bold text-slate-700 mb-3 border-b pb-2">Previous Evaluation Scores</h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-3 rounded shadow-sm border-l-4 border-l-blue-400">
                        <span className="block text-xs text-slate-500 uppercase font-semibold tracking-wider">Expert: Innovation</span>
                        <span className="text-xl font-bold text-slate-800">{record.expert_innovation || 'N/A'}<span className="text-sm text-slate-400 font-normal"> / 10</span></span>
                    </div>
                    <div className="bg-white p-3 rounded shadow-sm border-l-4 border-l-blue-400">
                        <span className="block text-xs text-slate-500 uppercase font-semibold tracking-wider">Expert: Feasibility</span>
                        <span className="text-xl font-bold text-slate-800">{record.expert_feasibility || 'N/A'}<span className="text-sm text-slate-400 font-normal"> / 10</span></span>
                    </div>
                    <div className="bg-white p-3 rounded shadow-sm border-l-4 border-l-blue-400">
                        <span className="block text-xs text-slate-500 uppercase font-semibold tracking-wider">Expert: Budget</span>
                        <span className="text-xl font-bold text-slate-800">{record.expert_budget || 'N/A'}<span className="text-sm text-slate-400 font-normal"> / 10</span></span>
                    </div>
                    <div className="bg-white p-3 rounded shadow-sm border-l-4 border-l-purple-500 transform transition-transform hover:scale-105">
                        <span className="block text-xs text-purple-600 uppercase font-bold tracking-wider">Screening Committee Avg</span>
                        <span className="text-3xl font-black text-purple-700">{record.screening_average || 'N/A'}<span className="text-lg text-purple-400 font-medium"> / 10</span></span>
                    </div>
                </div>
                {record.expert_recommendation && (
                    <div className="mt-4 pt-3 border-t text-sm">
                        <span className="font-semibold text-slate-600">Expert Recommendation: </span>
                        <Tag color={record.expert_recommendation.includes('Not') ? 'red' : 'green'}>{record.expert_recommendation}</Tag>
                    </div>
                )}
            </div>
        );
    };

    const rowClassName = (record) => {
        if (record.status === 'Ongoing' || record.status === 'Approved') return 'bg-green-50/50 hover:bg-green-50';
        if (record.status === 'Rejected') return 'bg-red-50/50 hover:bg-red-50';
        return '';
    };

    return (
        <div className="p-8 space-y-8 animate-fade-in-up">
            <header className="flex justify-between items-end">
                <div>
                    <Text className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1 block">Government Oversight</Text>
                    <Title level={2} className="!mb-0 !text-slate-800 !font-black tracking-tight">Executive Dashboard</Title>
                </div>
                <div className="text-right hidden sm:block">
                    <Text className="text-sm font-medium text-slate-400">Authority: <span className="text-indigo-600 font-bold uppercase tracking-wider">Final Decision State</span></Text>
                    <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
            </header>

            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Pending Decision', value: proposals.filter(p => p.status === 'Screening_Complete').length, icon: <EyeOutlined />, gradient: 'from-blue-600 to-indigo-600', shadowColor: 'rgba(59,130,246,0.2)' },
                    { label: 'Approved (Ongoing)', value: proposals.filter(p => p.status === 'Ongoing' || p.status === 'Approved').length, icon: <CheckCircleOutlined />, gradient: 'from-emerald-500 to-teal-500', shadowColor: 'rgba(16,185,129,0.2)' },
                    { label: 'Rejected', value: proposals.filter(p => p.status === 'Rejected').length, icon: <CloseCircleOutlined />, gradient: 'from-rose-500 to-red-600', shadowColor: 'rgba(239,68,68,0.2)' },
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

            <div className="glass-card rounded-2xl border-0 overflow-hidden shadow-lg">
                <Table
                    size="small"
                    columns={columns}
                    dataSource={proposals}
                    rowKey="id"
                    loading={loading}
                    expandable={{ expandedRowRender, expandRowByClick: true }}
                    rowClassName={rowClassName}
                    pagination={{ pageSize: 15 }}
                    className="premium-table"
                />
            </div>

            {/* Final Decision Modal */}
            <Modal
                title={
                    <div className="flex items-center space-x-2 border-b pb-3">
                        <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-white">
                            <CheckCircleOutlined />
                        </div>
                        <span className="text-xl font-extrabold text-slate-800">Final Decision & Sanction Order</span>
                    </div>
                }
                open={isDecisionModalVisible}
                onOk={handleDecisionSubmit}
                onCancel={() => setIsDecisionModalVisible(false)}
                okText="Submit Final Decision"
                okButtonProps={{ className: 'bg-slate-900 hover:bg-slate-800 font-semibold' }}
                confirmLoading={isSubmitting}
                destroyOnClose
                width={600}
                className="rounded-lg overflow-hidden"
            >
                {selectedProposal && (
                    <div className="py-4 space-y-6">
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Reviewing Proposal</span>
                            <h3 className="text-lg font-bold text-slate-800 mt-1">#{selectedProposal.id} - {selectedProposal.title}</h3>
                            <div className="mt-3 flex items-center space-x-4 text-sm">
                                <div><span className="text-slate-500">Screening Avg:</span> <span className="font-bold text-purple-700">{selectedProposal.screening_average}/10</span></div>
                                <div><span className="text-slate-500">Expert Rec:</span> <span className="font-bold">{selectedProposal.expert_recommendation}</span></div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Government Decision <span className="text-red-500">*</span></label>
                            <Select
                                className="w-full"
                                size="large"
                                placeholder="Select Approve or Reject"
                                value={decision}
                                onChange={setDecision}
                            >
                                <Option value="Approve"><span className="text-green-600 font-semibold flex items-center"><CheckCircleOutlined className="mr-2" />Approve & Grant Sanction</span></Option>
                                <Option value="Reject"><span className="text-red-600 font-semibold flex items-center"><CloseCircleOutlined className="mr-2" />Reject Proposal</span></Option>
                            </Select>
                        </div>

                        {decision === 'Approve' && (
                            <div className="bg-green-50 p-5 rounded-xl border border-green-200 animate-fade-in-down">
                                <label className="block text-sm font-bold text-green-900 mb-2">Upload Sanction Order (PDF) <span className="text-red-500">*</span></label>
                                <Upload {...uploadProps}>
                                    <Button icon={<CloudUploadOutlined />} size="large" className="w-[300px] border-green-300 hover:border-green-400 bg-white">
                                        Select Official PDF Document
                                    </Button>
                                </Upload>
                                <p className="text-xs text-green-700 mt-2">This document will be permanently attached to the proposal as the official sanction order.</p>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Committee Final Comments / Justification</label>
                            <TextArea
                                rows={4}
                                placeholder="Enter any final remarks or conditions of the grant..."
                                className="rounded-lg shadow-inner"
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                            />
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default GovernmentDashboard;
