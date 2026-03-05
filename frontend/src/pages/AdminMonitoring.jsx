import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Progress, Tag, message, Typography, Space, Tooltip } from 'antd';
import { EyeOutlined, CheckCircleOutlined, EditOutlined, FileTextOutlined } from '@ant-design/icons';
import { fetchAdminProjects, submitAnnualReview, closeoutProject } from '../api/monitoringApi';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function AdminMonitoring() {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    // Annual Review Modal State
    const [reviewModalVisible, setReviewModalVisible] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [reviewForm] = Form.useForm();
    const [reviewSubmitting, setReviewSubmitting] = useState(false);

    // Closeout Modal State
    const [closeoutModalVisible, setCloseoutModalVisible] = useState(false);
    const [closeoutForm] = Form.useForm();
    const [closeoutSubmitting, setCloseoutSubmitting] = useState(false);

    useEffect(() => {
        loadProjects();
    }, []);

    const loadProjects = async () => {
        setLoading(true);
        try {
            const data = await fetchAdminProjects();
            setProjects(data.projects || []);
        } catch (error) {
            message.error("Failed to load ongoing projects for monitoring.");
        } finally {
            setLoading(false);
        }
    };

    const handleOpenReview = (project) => {
        setSelectedProject(project);
        reviewForm.resetFields();
        reviewForm.setFieldsValue({ year: dayjs().year() });
        setReviewModalVisible(true);
    };

    const handleReviewSubmit = async (values) => {
        setReviewSubmitting(true);
        try {
            await submitAnnualReview(selectedProject.id, values.year, values.remarks);
            message.success("Annual Review remarks saved successfully.");
            setReviewModalVisible(false);
            loadProjects();
        } catch (error) {
            message.error("Failed to save annual review.");
        } finally {
            setReviewSubmitting(false);
        }
    };

    const handleOpenCloseout = (project) => {
        setSelectedProject(project);
        closeoutForm.resetFields();
        setCloseoutModalVisible(true);
    };

    const handleCloseoutSubmit = async (values) => {
        setCloseoutSubmitting(true);
        try {
            await closeoutProject(selectedProject.id, values.patents, values.products);
            message.success("Project marked as Completed successfully! It will now appear on the Success Stories page.");
            setCloseoutModalVisible(false);
            loadProjects();
        } catch (error) {
            message.error("Failed to closeout project.");
        } finally {
            setCloseoutSubmitting(false);
        }
    };

    const columns = [
        {
            title: 'Project Title',
            dataIndex: 'title',
            key: 'title',
            width: '25%',
            render: (text) => <span className="font-semibold text-slate-800 line-clamp-2">{text}</span>
        },
        {
            title: 'Principal Investigator',
            dataIndex: 'pi_name',
            key: 'pi_name',
            render: (text) => <span className="text-slate-600">{text}</span>
        },
        {
            title: 'Fund Utilization',
            key: 'utilization',
            width: '20%',
            render: (_, record) => {
                const total = parseFloat(record.budget || 0);
                const expended = parseFloat(record.total_expended || 0);
                const percent = total > 0 ? (expended / total) * 100 : 0;

                let strokeColor = '#1a56db'; // blue
                if (percent >= 90) strokeColor = '#10b981'; // green

                return (
                    <div>
                        <div className="flex justify-between text-[10px] text-slate-500 font-medium mb-1 tracking-wide">
                            <span>₹{expended.toLocaleString('en-IN')}</span>
                            <span>Total: ₹{total.toLocaleString('en-IN')}</span>
                        </div>
                        <Progress
                            percent={percent.toFixed(1)}
                            strokeColor={strokeColor}
                            size="small"
                            status={percent >= 100 ? 'success' : 'active'}
                        />
                    </div>
                );
            }
        },
        {
            title: 'Action Panel',
            key: 'actions',
            align: 'right',
            width: '25%',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Add Annual Remarks">
                        <Button
                            icon={<EditOutlined />}
                            onClick={() => handleOpenReview(record)}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                        />
                    </Tooltip>

                    <Button
                        type="primary"
                        icon={<CheckCircleOutlined />}
                        onClick={() => handleOpenCloseout(record)}
                        className="bg-emerald-600 hover:bg-emerald-500 border-none shadow-sm"
                    >
                        Project Closeout
                    </Button>
                </Space>
            )
        }
    ];

    const expandedRowRender = (record) => {
        if (!record.reviews || record.reviews.length === 0) {
            return <div className="text-slate-400 italic p-4 text-center">No Annual Reviews recorded yet.</div>;
        }
        return (
            <div className="bg-slate-50 p-6 rounded border border-slate-200 shadow-inner">
                <Title level={5} className="!mb-4 !text-slate-700">Official Committee Remarks History</Title>
                <div className="space-y-4">
                    {record.reviews.map((rev, index) => (
                        <div key={index} className="bg-white p-4 rounded shadow-sm border border-slate-100 flex gap-4 items-start">
                            <div className="bg-blue-100/50 p-2 rounded text-blue-700">
                                <FileTextOutlined className="text-xl" />
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="font-bold text-slate-800">Year: {rev.year}</span>
                                    <span className="text-xs text-slate-400 font-medium">{dayjs(rev.reviewed_at).format('DD MMM YYYY, hh:mm A')}</span>
                                </div>
                                <p className="text-slate-600 text-sm leading-relaxed">{rev.remarks}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 font-sans animate-fade-in">
            <div className="mb-8 border-b border-gray-200 pb-4">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin Monitoring Hub</h1>
                <p className="mt-2 text-sm text-slate-500">Track fund utilization, add annual reviews, and process project closeouts.</p>
            </div>

            <Table
                size="small"
                columns={columns}
                dataSource={projects}
                rowKey="id"
                loading={loading}
                expandable={{ expandedRowRender }}
                className="bg-white rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07)] border border-slate-100 overflow-hidden"
                pagination={{ pageSize: 10 }}
            />

            {/* ANNUAL REVIEW MODAL */}
            <Modal
                title={
                    <div className="flex items-center gap-2 text-slate-800">
                        <EditOutlined className="text-blue-600" />
                        <span>Record Annual Committee Review</span>
                    </div>
                }
                open={reviewModalVisible}
                onCancel={() => setReviewModalVisible(false)}
                footer={null}
                destroyOnClose
            >
                {selectedProject && (
                    <div className="mb-6 p-3 bg-slate-50 border border-slate-200 rounded text-sm text-slate-700">
                        <span className="font-semibold block mb-1">Project Target:</span>
                        {selectedProject.title}
                    </div>
                )}
                <Form form={reviewForm} layout="vertical" onFinish={handleReviewSubmit}>
                    <Form.Item name="year" label="Review Year" rules={[{ required: true }]}>
                        <InputNumber className="w-full text-lg" />
                    </Form.Item>
                    <Form.Item name="remarks" label="Committee Remarks / Assessment" rules={[{ required: true, message: 'Please enter remarks' }]}>
                        <TextArea rows={6} placeholder="Enter official findings and directives from the review committee..." className="text-base" />
                    </Form.Item>
                    <Form.Item className="mb-0 mt-6 text-right">
                        <Button onClick={() => setReviewModalVisible(false)} className="mr-3">Cancel</Button>
                        <Button type="primary" htmlType="submit" loading={reviewSubmitting} className="bg-blue-600">Save Record</Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* PROJECT CLOSEOUT MODAL */}
            <Modal
                title={
                    <div className="flex items-center gap-2 text-emerald-700">
                        <CheckCircleOutlined />
                        <span>Initiate Project Closeout Phase</span>
                    </div>
                }
                open={closeoutModalVisible}
                onCancel={() => setCloseoutModalVisible(false)}
                footer={null}
                destroyOnClose
            >
                <div className="mb-6 bg-emerald-50 p-4 rounded-lg border border-emerald-100">
                    <p className="text-xs uppercase tracking-wider font-semibold text-emerald-600 mb-2">Finalization Process</p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                        Completing this form will officially move the project to the <strong>Completed</strong> state. Please ensure all details below regarding achievements are accurate as they will be publicly highlighted on the CMRG Success Stories page.
                    </p>
                </div>

                <Form form={closeoutForm} layout="vertical" onFinish={handleCloseoutSubmit}>
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item name="patents" label="Patents Generated" rules={[{ required: true }]} initialValue={0}>
                            <InputNumber min={0} className="w-full text-lg" size="large" />
                        </Form.Item>
                        <Form.Item name="products" label="Products Developed" rules={[{ required: true }]} initialValue={0}>
                            <InputNumber min={0} className="w-full text-lg" size="large" />
                        </Form.Item>
                    </div>

                    <Form.Item className="mb-0 mt-6 text-right border-t border-slate-100 pt-6">
                        <Button onClick={() => setCloseoutModalVisible(false)} className="mr-3" size="large">Cancel</Button>
                        <Button type="primary" htmlType="submit" loading={closeoutSubmitting} size="large" className="bg-emerald-600 hover:bg-emerald-500 border-none">
                            Mark as Completed
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}
