import React, { useState, useEffect } from 'react';
import { Table, Steps, Button, Modal, Form, InputNumber, Upload, message, Alert, Tabs, Space, Typography, Tag, Card } from 'antd';
import { UploadOutlined, InfoCircleOutlined, CheckCircleOutlined, SyncOutlined, FileTextOutlined } from '@ant-design/icons';
import { fetchApplicantProjects, submitQuarterlyReport } from '../api/monitoringApi';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;

export default function ApplicantMonitoring() {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploadModalVisible, setUploadModalVisible] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [form] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        loadProjects();
    }, []);

    const loadProjects = async () => {
        setLoading(true);
        try {
            // Read the actual logged-in user from localStorage
            const storedUser = localStorage.getItem('cmrg_user');
            const user = storedUser ? JSON.parse(storedUser) : null;
            const userId = user?.id;

            if (!userId) {
                message.error("You are not logged in. Please log in again.");
                setLoading(false);
                return;
            }

            const data = await fetchApplicantProjects(userId);
            setProjects(data.projects || []);
        } catch (error) {
            message.error("Failed to load your active projects.");
        } finally {
            setLoading(false);
        }
    };

    const handleUploadClick = (project) => {
        setSelectedProject(project);
        form.resetFields();
        form.setFieldsValue({ quarter: project.current_quarter });
        setUploadModalVisible(true);
    };

    const handleUploadSubmit = async (values) => {
        if (!values.qpr_pdf || values.qpr_pdf.fileList.length === 0) {
            message.error("Please explicitly upload the Quarterly Progress Report (QPR) PDF.");
            return;
        }
        if (!values.soe_pdf || values.soe_pdf.fileList.length === 0) {
            message.error("Please explicitly upload the Statement of Expenditure (SoE) PDF.");
            return;
        }

        setSubmitting(true);
        const formData = new FormData();
        formData.append('quarter', values.quarter);
        formData.append('expenditure_amount', values.expenditure_amount || 0);
        formData.append('qpr_pdf', values.qpr_pdf.fileList[0].originFileObj);
        formData.append('soe_pdf', values.soe_pdf.fileList[0].originFileObj);

        try {
            await submitQuarterlyReport(selectedProject.id, formData);
            message.success("Quarterly Reports submitted successfully!");
            setUploadModalVisible(false);
            loadProjects(); // Refresh data to update milestone tracker
        } catch (error) {
            message.error("Error submitting reports.");
        } finally {
            setSubmitting(false);
        }
    };

    const normFile = (e) => {
        if (Array.isArray(e)) return e;
        return e && e.fileList;
    };

    const isDelayAlertActive = (project) => {
        if (project.status === 'Completed') return false;

        let lastDate = dayjs(project.decision_date);
        if (project.reports && project.reports.length > 0) {
            const latestReport = project.reports[project.reports.length - 1];
            lastDate = dayjs(latestReport.submitted_at);
        }

        const now = dayjs();
        const monthsDiff = now.diff(lastDate, 'month', true);
        return monthsDiff >= 3.0; // Delayed if 3+ months have passed
    };

    // Columns for the projects table
    const columns = [
        {
            title: 'Project Title',
            dataIndex: 'title',
            key: 'title',
            render: (text) => <span className="font-semibold text-slate-800">{text}</span>
        },
        {
            title: 'Total Budget (₹)',
            dataIndex: 'budget',
            key: 'budget',
            render: (val) => val ? val.toLocaleString('en-IN') : 'N/A'
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status) => (
                <Tag color={status === 'Completed' ? 'green' : 'blue'} className="uppercase tracking-wide font-bold">
                    {status}
                </Tag>
            )
        },
        {
            title: 'Current Phase',
            key: 'phase',
            render: (_, record) => (
                <span className="text-slate-600 font-medium">
                    Quarter {record.current_quarter || 1}
                </span>
            )
        },
        {
            title: 'Actions',
            key: 'actions',
            align: 'right',
            render: (_, record) => (
                record.status === 'Ongoing' && (
                    <Button
                        type="primary"
                        icon={<UploadOutlined />}
                        onClick={() => handleUploadClick(record)}
                        className="bg-cmrg-primary hover:bg-blue-600 shadow-md"
                    >
                        Submit Q{record.current_quarter || 1} Reports
                    </Button>
                )
            )
        }
    ];

    // Expandable row to render Milestone Tracker
    const expandedRowRender = (project) => {
        const totalQuarters = 12; // Assuming Faculty (3 years = 12 quarters). Students would be 8.

        // Build ant design steps items
        const stepItems = Array.from({ length: totalQuarters }).map((_, i) => {
            const quarterNum = i + 1;
            const completed = quarterNum < project.current_quarter;
            const isCurrent = quarterNum === project.current_quarter;

            // Look for matching report
            const report = project.reports?.find(r => r.quarter === quarterNum);

            let status = 'wait';
            if (completed) status = 'finish';
            if (isCurrent && project.status !== 'Completed') status = 'process';

            return {
                title: `Q${quarterNum}`,
                status: status,
                description: completed && report ? (
                    <div className="text-[10px] mt-1 text-slate-500 whitespace-nowrap">
                        Expended: ₹{parseFloat(report.expenditure_amount).toLocaleString('en-IN')}
                    </div>
                ) : null,
                icon: completed ? <CheckCircleOutlined className="text-green-500" /> : (isCurrent ? <SyncOutlined spin className="text-blue-500" /> : undefined)
            };
        });

        const showDelayAlert = isDelayAlertActive(project);

        return (
            <div className="p-6 bg-slate-50 rounded-lg border border-slate-200 shadow-inner my-2">
                <Title level={5} className="!mb-4 !text-slate-700">Project Execution Timeline & Milestones</Title>

                {showDelayAlert && (
                    <Alert
                        message={<span className="font-semibold text-red-800">Submission Delay Detected</span>}
                        description={<span className="text-red-700">It has been over 3 months since your last report / approval date. Please submit the pending Quarterly Progress Report (QPR) immediately to ensure continuous fund disbursement.</span>}
                        type="error"
                        showIcon
                        icon={<InfoCircleOutlined />}
                        className="mb-8 border-red-300 bg-red-50"
                    />
                )}

                <div className="overflow-x-auto pb-4">
                    <Steps
                        size="small"
                        current={project.current_quarter - 1}
                        items={stepItems}
                        className="min-w-[800px]"
                    />
                </div>

                {project.reports && project.reports.length > 0 && (
                    <div className="mt-8">
                        <Title level={5} className="!mb-4 !text-slate-700">Submission History</Title>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {project.reports.map(r => (
                                <Card size="small" key={r.quarter} className="border-slate-200 hover:shadow-md transition">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="font-bold text-slate-700 text-sm">Quarter {r.quarter}</span>
                                        <span className="text-xs text-slate-400">{dayjs(r.submitted_at).format('DD MMM YYYY')}</span>
                                    </div>
                                    <div className="mt-2 space-y-1">
                                        <p className="text-xs text-slate-600 truncate flex items-center gap-1"><FileTextOutlined className="text-blue-500" /> QPR Report Submitted</p>
                                        <p className="text-xs text-slate-600 truncate flex items-center gap-1"><FileTextOutlined className="text-blue-500" /> SoE Submitted</p>
                                    </div>
                                    <div className="mt-3 pt-2 border-t border-slate-100 flex justify-between">
                                        <span className="text-xs font-semibold text-slate-500">Expenditure:</span>
                                        <span className="text-xs font-bold text-slate-800">₹{parseFloat(r.expenditure_amount).toLocaleString('en-IN')}</span>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 font-garamond animate-fade-in">
            <div className="mb-8 flex justify-between items-end border-b border-gray-200 pb-4">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight text-slate-900">Project Monitoring</h1>
                    <p className="mt-2 text-base text-slate-500">Track milestones and submit quarterly progress reports for your ongoing grants.</p>
                </div>
            </div>

            <Table
                size="small"
                columns={columns}
                dataSource={projects}
                rowKey="id"
                loading={loading}
                expandable={{ expandedRowRender }}
                className="bg-white rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07)] border border-slate-100 overflow-hidden"
                pagination={false}
            />

            {/* UPOLOAD MODAL */}
            <Modal
                title={
                    <div className="flex items-center gap-2 text-slate-800">
                        <UploadOutlined className="text-blue-600" />
                        <span>Submit Quarterly Monitoring Documents</span>
                    </div>
                }
                open={uploadModalVisible}
                onCancel={() => setUploadModalVisible(false)}
                footer={null}
                destroyOnClose
            >
                {selectedProject && (
                    <div className="mb-6 bg-blue-50 p-4 rounded-lg border border-blue-100">
                        <p className="text-xs uppercase tracking-wider font-semibold text-blue-600 mb-1">Target Project</p>
                        <p className="font-bold text-slate-800 truncate">{selectedProject.title}</p>
                        <p className="text-sm font-medium text-slate-600 mt-1">Pending Submission: <span className="text-blue-700">Quarter {selectedProject.current_quarter}</span></p>
                    </div>
                )}

                <Form form={form} layout="vertical" onFinish={handleUploadSubmit}>
                    <Form.Item name="quarter" hidden>
                        <InputNumber />
                    </Form.Item>

                    <Form.Item
                        name="qpr_pdf"
                        label={<span className="font-semibold text-slate-700">Quarterly Progress Report (QPR) [PDF Only]</span>}
                        valuePropName="fileList"
                        getValueFromEvent={normFile}
                        rules={[{ required: true, message: 'Please upload the QPR document' }]}
                    >
                        <Upload name="qpr" beforeUpload={() => false} maxCount={1} accept=".pdf">
                            <Button icon={<UploadOutlined />}>Select QPR File</Button>
                        </Upload>
                    </Form.Item>

                    <Form.Item
                        name="soe_pdf"
                        label={<span className="font-semibold text-slate-700">Statement of Expenditure (SoE) & Utilization Certificate [PDF Only]</span>}
                        valuePropName="fileList"
                        getValueFromEvent={normFile}
                        rules={[{ required: true, message: 'Please upload the SoE document' }]}
                    >
                        <Upload name="soe" beforeUpload={() => false} maxCount={1} accept=".pdf">
                            <Button icon={<UploadOutlined />}>Select SoE File</Button>
                        </Upload>
                    </Form.Item>

                    <Form.Item
                        name="expenditure_amount"
                        label={<span className="font-semibold text-slate-700">Total Expenditure Claimed for this Quarter (₹)</span>}
                        rules={[{ required: true, message: 'Please enter the expenditure amount' }]}
                    >
                        <InputNumber
                            className="w-full"
                            size="large"
                            placeholder="e.g. 150000"
                            formatter={value => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={value => value.replace(/\₹\s?|(,*)/g, '')}
                        />
                    </Form.Item>

                    <Form.Item className="mb-0 mt-8">
                        <div className="flex gap-3 justify-end">
                            <Button onClick={() => setUploadModalVisible(false)} size="large">Cancel</Button>
                            <Button type="primary" htmlType="submit" loading={submitting} size="large" className="bg-blue-600 hover:bg-blue-500 font-semibold shadow-md">
                                Secure Submit Forms
                            </Button>
                        </div>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}
