import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Tabs, Upload, Avatar, Card, Typography, Alert, message, Divider, Switch } from 'antd';
import { UserOutlined, LockOutlined, CameraOutlined, PhoneOutlined, SafetyCertificateOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

export default function Profile() {
    const [form] = Form.useForm();
    const [passwordForm] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('1');

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const token = localStorage.getItem('cmrg_token');
            const response = await fetch('http://localhost:5000/api/user/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();
            if (data.success) {
                setUser(data.user);
                form.setFieldsValue({
                    mobile_number: data.user.mobile_number
                });
            }
        } catch (error) {
            message.error("Failed to fetch profile");
        }
    };

    const onUpdateProfile = async (values) => {
        setLoading(true);
        try {
            const token = localStorage.getItem('cmrg_token');
            const response = await fetch('http://localhost:5000/api/user/update-profile', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(values),
            });
            const data = await response.json();
            if (data.success) {
                message.success("Profile updated successfully");
                fetchProfile();
            }
        } catch (error) {
            message.error("Update failed");
        } finally {
            setLoading(false);
        }
    };

    const onChangePassword = async (values) => {
        setLoading(true);
        try {
            const token = localStorage.getItem('cmrg_token');
            const response = await fetch('http://localhost:5000/api/user/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(values),
            });
            const data = await response.json();
            if (data.success) {
                message.success("Password changed successfully");
                passwordForm.resetFields();
            } else {
                message.error(data.error || "Password change failed");
            }
        } catch (error) {
            message.error("Server error");
        } finally {
            setLoading(false);
        }
    };

    if (!user) return <div className="p-8 text-center"><Text type="secondary">Loading profile...</Text></div>;

    return (
        <div className="p-6 max-w-5xl mx-auto font-sans">
            <header className="mb-8">
                <Title level={2} className="!mb-1 !text-slate-800 tracking-tight !font-black">Account Settings</Title>
                <Text className="text-slate-500 text-sm font-medium">Manage your personal information and security preferences.</Text>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Left Sidebar Tabs */}
                <div className="md:col-span-1">
                    <Card className="rounded-xl shadow-sm border-slate-100 overflow-hidden" bodyStyle={{ padding: 0 }}>
                        <div className="p-6 text-center border-b border-slate-50">
                            <Avatar
                                size={80}
                                src={user.profile_image_path}
                                icon={<UserOutlined />}
                                className="bg-blue-100 text-blue-600 mb-4 ring-4 ring-blue-50"
                            />
                            <Title level={4} className="!mb-0 !font-bold text-slate-800">{user.name}</Title>
                            <Text className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">{user.role.replace('_', ' ')}</Text>
                        </div>
                        <div className="flex flex-col">
                            <button
                                onClick={() => setActiveTab('1')}
                                className={`px-6 py-4 text-left text-sm font-bold transition-colors ${activeTab === '1' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                            >
                                <UserOutlined className="mr-3" /> General Details
                            </button>
                            <button
                                onClick={() => setActiveTab('2')}
                                className={`px-6 py-4 text-left text-sm font-bold transition-colors ${activeTab === '2' ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                            >
                                <LockOutlined className="mr-3" /> Security & Privacy
                            </button>
                        </div>
                    </Card>
                </div>

                {/* Right Side Forms */}
                <div className="md:col-span-3">
                    <Card className="rounded-xl shadow-sm border-slate-100">
                        {activeTab === '1' ? (
                            <section className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <Title level={4} className="!mb-6 !font-black text-slate-800">General Information</Title>

                                <Form form={form} layout="vertical" onFinish={onUpdateProfile} size="large" requiredMark={false}>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                                        <Form.Item label={<span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</span>}>
                                            <Input value={user.name} disabled className="h-10 rounded-lg bg-slate-50 border-slate-200" />
                                        </Form.Item>
                                        <Form.Item label={<span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address</span>}>
                                            <Input value={user.email} disabled className="h-10 rounded-lg bg-slate-50 border-slate-200" />
                                        </Form.Item>
                                        <Form.Item label={<span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Institution</span>}>
                                            <Input value={user.institution_name} disabled className="h-10 rounded-lg bg-slate-50 border-slate-200" />
                                        </Form.Item>
                                        <Form.Item
                                            name="mobile_number"
                                            label={<span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Mobile Number</span>}
                                            rules={[{ required: true, message: 'Required' }]}
                                        >
                                            <Input prefix={<PhoneOutlined className="text-slate-400" />} placeholder="9876543210" className="h-10 rounded-lg bg-white border-slate-200 hover:border-blue-400 transition-colors" />
                                        </Form.Item>
                                    </div>

                                    <Divider className="my-8" />

                                    <div className="mb-8">
                                        <Title level={5} className="!mb-4 !font-bold text-slate-800">Profile Picture</Title>
                                        <div className="flex items-center gap-6">
                                            <Avatar size={64} src={user.profile_image_path} icon={<UserOutlined />} className="bg-slate-100 text-slate-400" />
                                            <Upload showUploadList={false}>
                                                <Button icon={<CameraOutlined />} className="rounded-lg h-9 font-bold border-slate-200 hover:border-blue-400 hover:text-blue-600">Change Photo</Button>
                                            </Upload>
                                            <Text className="text-slate-400 text-xs">Recommended: 200x200px PNG or JPG.</Text>
                                        </div>
                                    </div>

                                    <Button type="primary" htmlType="submit" loading={loading} className="h-11 px-8 bg-blue-600 hover:bg-blue-500 font-bold rounded-lg shadow-lg border-0 transition-all">
                                        Update Profile
                                    </Button>
                                </Form>
                            </section>
                        ) : (
                            <section className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <Title level={4} className="!mb-6 !font-black text-slate-800">Security Settings</Title>

                                <div className="mb-10 p-5 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-4">
                                    <SafetyCertificateOutlined className="text-xl text-blue-600 mt-0.5" />
                                    <div>
                                        <Title level={5} className="!mb-1 !font-bold text-blue-900">Two-Factor Authentication</Title>
                                        <Text className="text-blue-700/70 text-sm block mb-4">Add an extra layer of security to your account by enabling SMS or App-based 2FA.</Text>
                                        <div className="flex items-center gap-3 bg-white/50 w-fit px-3 py-2 rounded-lg border border-blue-200">
                                            <Switch size="small" />
                                            <span className="text-xs font-bold text-blue-800">Enable 2FA</span>
                                        </div>
                                    </div>
                                </div>

                                <Divider className="my-8" />

                                <Title level={5} className="!mb-6 !font-bold text-slate-800">Change Password</Title>
                                <Form form={passwordForm} layout="vertical" onFinish={onChangePassword} size="large" requiredMark={false} className="max-w-md">
                                    <Form.Item
                                        name="currentPassword"
                                        label={<span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Current Password</span>}
                                        rules={[{ required: true, message: 'Required' }]}
                                    >
                                        <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="••••••••" className="h-10 rounded-lg bg-white border-slate-200" />
                                    </Form.Item>

                                    <Form.Item
                                        name="newPassword"
                                        label={<span className="text-xs font-bold text-slate-700 uppercase tracking-wider">New Password</span>}
                                        rules={[{ required: true, message: 'Required' }, { min: 6, message: 'At least 6 chars' }]}
                                    >
                                        <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="••••••••" className="h-10 rounded-lg bg-white border-slate-200" />
                                    </Form.Item>

                                    <Form.Item
                                        name="confirmPassword"
                                        label={<span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Confirm New Password</span>}
                                        dependencies={['newPassword']}
                                        rules={[
                                            { required: true, message: 'Required' },
                                            ({ getFieldValue }) => ({
                                                validator(_, value) {
                                                    if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                                                    return Promise.reject(new Error('Passwords do not match'));
                                                },
                                            }),
                                        ]}
                                    >
                                        <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="••••••••" className="h-10 rounded-lg bg-white border-slate-200" />
                                    </Form.Item>

                                    <Button type="primary" htmlType="submit" loading={loading} className="h-11 px-8 bg-slate-800 hover:bg-slate-700 font-bold rounded-lg shadow-lg border-0 transition-all mt-2">
                                        Update Password
                                    </Button>
                                </Form>
                            </section>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}
