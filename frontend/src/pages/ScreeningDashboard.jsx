import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Tag, InputNumber, notification, Input, DatePicker, Upload, message, Typography } from 'antd';
import { VideoCameraOutlined, FormOutlined, UploadOutlined, CloudUploadOutlined, CheckCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import { fetchScreeningProposals, scheduleScreening, submitScreeningScore } from '../api/screeningApi';

const { TextArea } = Input;
const { Title, Text } = Typography;

const ScreeningDashboard = () => {
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);

    // Schedule Modal State
    const [isScheduleModalVisible, setIsScheduleModalVisible] = useState(false);
    const [selectedProposalForSchedule, setSelectedProposalForSchedule] = useState(null);
    const [meetingDate, setMeetingDate] = useState(null);
    const [meetingLink, setMeetingLink] = useState('');
    const [fileList, setFileList] = useState([]);
    const [isScheduling, setIsScheduling] = useState(false);

    // Score Modal State
    const [isScoreModalVisible, setIsScoreModalVisible] = useState(false);
    const [selectedProposalForScore, setSelectedProposalForScore] = useState(null);
    const [scores, setScores] = useState({ m1: null, m2: null, m3: null, m4: null });
    const [comments, setComments] = useState('');
    const [isScoring, setIsScoring] = useState(false);

    useEffect(() => {
        loadProposals();
    }, []);

    const loadProposals = async () => {
        try {
            setLoading(true);
            const res = await fetchScreeningProposals();
            if (res.success) {
                setProposals(res.data);
            } else {
                notification.error({ message: 'Error', description: res.error });
            }
        } catch (err) {
            notification.error({ message: 'Network Error', description: 'Failed to fetch screening proposals.' });
        } finally {
            setLoading(false);
        }
    };

    // ─── Schedule Logic ────────────────────────────────────────────────────────
    const openScheduleModal = (record) => {
        setSelectedProposalForSchedule(record);
        setMeetingDate(null);
        setMeetingLink('');
        setFileList([]);
        setIsScheduleModalVisible(true);
    };

    const handleScheduleSubmit = async () => {
        if (!meetingDate) {
            notification.warning({ message: 'Validation', description: 'Meeting date is required.' });
            return;
        }

        setIsScheduling(true);
        const formData = new FormData();
        // Send ISO string directly, backend parses it
        formData.append('meeting_date', meetingDate.toISOString().slice(0, 19).replace('T', ' ')); // MySQL format YYYY-MM-DD HH:mm:ss
        formData.append('meeting_link', meetingLink);
        if (fileList.length > 0) {
            formData.append('ppt_file', fileList[0]);
        }

        try {
            const res = await scheduleScreening(selectedProposalForSchedule.id, formData);
            if (res.success) {
                notification.success({ message: 'Scheduled Successfully', description: 'Presentation schedule and PPT saved.' });
                setIsScheduleModalVisible(false);
                loadProposals(); // refresh table
            } else {
                notification.error({ message: 'Error', description: res.error });
            }
        } catch (err) {
            notification.error({ message: 'Network Error', description: 'Failed to save schedule.' });
        } finally {
            setIsScheduling(false);
        }
    };

    const uploadProps = {
        onRemove: (file) => {
            setFileList([]);
        },
        beforeUpload: (file) => {
            const isPPTOrPDF = file.name.endsWith('.ppt') || file.name.endsWith('.pptx') || file.name.endsWith('.pdf');
            if (!isPPTOrPDF) {
                message.error('You can only upload .ppt, .pptx, or .pdf files!');
                return Upload.LIST_IGNORE;
            }
            setFileList([file]);
            return false; // Prevent auto-upload
        },
        fileList,
    };

    // ─── Scoring Logic ─────────────────────────────────────────────────────────
    const openScoreModal = (record) => {
        setSelectedProposalForScore(record);
        setScores({ m1: null, m2: null, m3: null, m4: null });
        setComments('');
        setIsScoreModalVisible(true);
    };

    const calculateAverage = () => {
        const vals = Object.values(scores).map(v => parseFloat(v) || 0);
        const sum = vals.reduce((a, b) => a + b, 0);
        return (sum / 4).toFixed(2);
    };

    const handleScoreChange = (member, value) => {
        setScores(prev => ({ ...prev, [member]: value }));
    };

    const handleScoreSubmit = async () => {
        if (Object.values(scores).some(v => v === null || v === undefined)) {
            notification.warning({ message: 'Validation', description: 'Scores from all 4 members are required.' });
            return;
        }

        setIsScoring(true);
        const payload = {
            member1_score: scores.m1,
            member2_score: scores.m2,
            member3_score: scores.m3,
            member4_score: scores.m4,
            comments
        };

        try {
            const res = await submitScreeningScore(selectedProposalForScore.id, payload);
            if (res.success) {
                notification.success({ message: 'Scores Saved', description: `Average Score: ${res.average_score}` });
                setIsScoreModalVisible(false);
                loadProposals(); // refresh table
            } else {
                notification.error({ message: 'Error', description: res.error });
            }
        } catch (err) {
            notification.error({ message: 'Network Error', description: 'Failed to submit scores.' });
        } finally {
            setIsScoring(false);
        }
    };

    // ─── Table Columns ─────────────────────────────────────────────────────────
    const columns = [
        {
            title: 'Proposal ID',
            dataIndex: 'id',
            key: 'id',
            width: 100,
        },
        {
            title: 'Title',
            dataIndex: 'title',
            key: 'title',
            ellipsis: true,
        },
        {
            title: 'PI Name',
            dataIndex: 'pi_name',
            key: 'pi_name',
        },
        {
            title: 'Discipline',
            dataIndex: 'discipline',
            key: 'discipline',
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                let color = 'blue';
                if (status === 'Expert_Review_Complete') color = 'cyan';
                if (status === 'Screening_Complete') color = 'green';
                return <Tag color={color}>{status.replace(/_/g, ' ')}</Tag>;
            }
        },
        {
            title: 'Avg Score',
            key: 'average_score',
            render: (_, record) => (
                record.average_score ? <span className="font-semibold text-green-600">{record.average_score} / 10</span> : <span className="text-gray-400">Not Scored</span>
            )
        },
        {
            title: 'Action',
            key: 'action',
            render: (_, record) => (
                <div className="flex space-x-2">
                    <Button
                        type="default"
                        size="small"
                        icon={<VideoCameraOutlined />}
                        onClick={() => openScheduleModal(record)}
                        disabled={record.status === 'Screening_Complete'}
                    >
                        Schedule
                    </Button>
                    <Button
                        type="primary"
                        size="small"
                        icon={<FormOutlined />}
                        onClick={() => openScoreModal(record)}
                        disabled={record.status === 'Screening_Complete'}
                    >
                        Score
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="p-8 space-y-8 animate-fade-in-up">
            <header className="flex justify-between items-end">
                <div>
                    <Text className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1 block">Committee Portal</Text>
                    <Title level={2} className="!mb-0 !text-slate-800 !font-black tracking-tight">Screening Dashboard</Title>
                </div>
                <div className="text-right hidden sm:block">
                    <Text className="text-sm font-medium text-slate-400">Status: <span className="text-emerald-600 font-bold uppercase tracking-wider">Active Round</span></Text>
                    <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
            </header>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Pending Screening', value: proposals.filter(p => p.status === 'Expert_Review_Complete').length, icon: <VideoCameraOutlined />, gradient: 'from-blue-600 to-indigo-600', shadowColor: 'rgba(59,130,246,0.2)' },
                    { label: 'Screening Completed', value: proposals.filter(p => p.status === 'Screening_Complete' || p.status === 'Approved').length, icon: <CheckCircleOutlined />, gradient: 'from-emerald-500 to-teal-500', shadowColor: 'rgba(16,185,129,0.2)' },
                    { label: 'Total Proposals', value: proposals.length, icon: <FileTextOutlined />, gradient: 'from-indigo-600 to-violet-600', shadowColor: 'rgba(79,70,229,0.2)' },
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
                    pagination={{ pageSize: 10 }}
                    className="premium-table"
                />
            </div>

            {/* Schedule Modal */}
            <Modal
                title={
                    <div className="flex items-center space-x-2">
                        <VideoCameraOutlined className="text-blue-500 text-xl" />
                        <span className="text-lg font-bold">Schedule Presentation</span>
                    </div>
                }
                open={isScheduleModalVisible}
                onOk={handleScheduleSubmit}
                onCancel={() => setIsScheduleModalVisible(false)}
                okText="Save Schedule & PPT"
                confirmLoading={isScheduling}
                destroyOnClose
                className="rounded-xl"
            >
                {selectedProposalForSchedule && (
                    <div className="space-y-6 mt-4">
                        <div className="bg-blue-50 p-4 border border-blue-100 rounded-lg">
                            <p className="font-semibold text-blue-800">Proposal #{selectedProposalForSchedule.id}</p>
                            <p className="text-blue-600 text-sm mt-1">{selectedProposalForSchedule.title}</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Meeting Date & Time <span className="text-red-500">*</span></label>
                            <DatePicker
                                showTime
                                className="w-full h-10 rounded-md"
                                onChange={(date) => setMeetingDate(date ? date.toDate() : null)}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Video Meeting Link</label>
                            <Input
                                placeholder="https://zoom.us/j/..."
                                className="h-10 rounded-md"
                                value={meetingLink}
                                onChange={(e) => setMeetingLink(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Upload PI's Presentation (PPT/PDF)</label>
                            <Upload {...uploadProps}>
                                <Button icon={<CloudUploadOutlined />} className="h-10 rounded-md">Select PPT/PDF File</Button>
                            </Upload>
                            <p className="text-xs text-slate-400 mt-2">Required for Stage 4 Evaluation. Max size: 50MB.</p>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Score Modal */}
            <Modal
                title={
                    <div className="flex items-center space-x-2">
                        <FormOutlined className="text-indigo-500 text-xl" />
                        <span className="text-lg font-bold">Combined Scoring Sheet</span>
                    </div>
                }
                open={isScoreModalVisible}
                onOk={handleScoreSubmit}
                onCancel={() => setIsScoreModalVisible(false)}
                okText="Submit Combined Scores"
                confirmLoading={isScoring}
                destroyOnClose
                width={700}
                className="rounded-xl"
            >
                {selectedProposalForScore && (
                    <div className="mt-4">
                        <div className="bg-indigo-50 p-4 border border-indigo-100 rounded-lg mb-6">
                            <p className="font-semibold text-indigo-800">Evaluating Proposal #{selectedProposalForScore.id}</p>
                            <p className="text-indigo-600 text-sm mt-1">{selectedProposalForScore.title}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                            {['m1', 'm2', 'm3', 'm4'].map((member, i) => (
                                <div key={member} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-indigo-400"></div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2 pl-2">Committee Member {i + 1} Score</label>
                                    <div className="pl-2">
                                        <InputNumber
                                            min={0}
                                            max={10}
                                            step={0.5}
                                            className="w-full text-lg font-medium"
                                            size="large"
                                            placeholder={`Score / 10`}
                                            value={scores[member]}
                                            onChange={(val) => handleScoreChange(member, val)}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-center mb-6">
                            <div className="bg-slate-800 text-white rounded-lg px-8 py-4 shadow-lg text-center transform transition-all duration-300 hover:scale-105">
                                <p className="text-sm text-slate-300 font-medium uppercase tracking-wider mb-1">Calculated Average</p>
                                <div className="text-5xl font-extrabold flex items-baseline justify-center">
                                    {calculateAverage()} <span className="text-2xl text-slate-400 ml-2 font-medium">/ 10</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Committee Final Comments</label>
                            <TextArea
                                rows={4}
                                placeholder="Enter consolidated comments and justifications from the committee..."
                                className="rounded-lg border-slate-300"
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

export default ScreeningDashboard;
