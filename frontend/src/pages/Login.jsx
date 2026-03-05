import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Select, Alert, Typography } from 'antd';
import Header from '../components/Header/Header';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined, RightOutlined } from '@ant-design/icons';
import Footer from '../components/Footer/Footer';

const { Title, Text } = Typography;
const { Option } = Select;

export default function Login() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const onFinish = async (values) => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });

            const data = await response.json();

            if (data.success) {
                // Store auth data
                localStorage.setItem('cmrg_token', data.token);
                localStorage.setItem('cmrg_user', JSON.stringify(data.user));

                // Redirect based on backend role
                const role = data.user.role;
                if (role === 'Admin') navigate('/monitoring/admin');
                else if (role === 'Expert') navigate('/expert');
                else if (role === 'Screening_Committee') navigate('/screening');
                else if (role === 'Government_Committee') navigate('/government');
                else navigate('/monitoring/applicant');
            } else {
                setError(data.error || "Login failed");
            }
        } catch (err) {
            setError("Connection failed. Is the backend running?");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col font-sans bg-slate-50 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-100 opacity-60 z-0 pointer-events-none"></div>
            <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/20 blur-[120px] pointer-events-none z-0"></div>
            <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/20 blur-[120px] pointer-events-none z-0"></div>

            <Header />

            <div className="flex-1 flex items-center justify-center relative p-4 sm:p-8 z-10 my-8 py-8">
                <div className="max-w-lg w-full bg-white/90 backdrop-blur-xl rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-white overflow-hidden relative z-10 animate-fade-in-up">
                    <div className="p-8 sm:p-10">
                        <div className="flex flex-col items-center text-center mb-10">
                            <div className="w-16 h-16 bg-blue-50/80 rounded-2xl flex items-center justify-center border border-blue-100/50 mb-4 shadow-sm">
                                <SafetyCertificateOutlined className="text-3xl text-blue-600" />
                            </div>
                            <Title level={2} className="!mb-1 !text-slate-800 tracking-tight !font-extrabold">CMRG Portal</Title>
                            <Text className="text-slate-500 font-medium text-lg">Secure Authentication Checkpoint</Text>
                        </div>

                        {error && <Alert message={error} type="error" showIcon className="mb-6 rounded-xl border-red-200" />}

                        <Form
                            name="login_form"
                            layout="horizontal"
                            labelAlign="left"
                            labelCol={{ span: 7 }}
                            wrapperCol={{ span: 17 }}
                            onFinish={onFinish}
                            size="large"
                            requiredMark={false}
                            initialValues={{ role: "Faculty_PI" }}
                            className="font-medium"
                        >
                            <Form.Item name="role" label={<span className="font-semibold text-slate-700 text-lg">Account Role</span>} rules={[{ required: true, message: 'Select a role' }]}>
                                <Select placeholder="Select role" className="w-full text-lg h-12">
                                    <Option value="Faculty_PI"><span className="font-medium text-slate-700 text-lg">Faculty PI</span></Option>
                                    <Option value="Student_PI"><span className="font-medium text-slate-700 text-lg">Student PI</span></Option>
                                    <Option value="Admin"><span className="font-medium text-slate-700 text-lg">Administrator</span></Option>
                                    <Option value="Expert"><span className="font-medium text-slate-700 text-lg">Expert Reviewer</span></Option>
                                    <Option value="Screening_Committee"><span className="font-medium text-slate-700 text-lg">Screening Committee</span></Option>
                                    <Option value="Government_Committee"><span className="font-medium text-slate-700 text-lg">Gov. Committee</span></Option>
                                </Select>
                            </Form.Item>

                            <Form.Item name="email" label={<span className="font-semibold text-slate-700 text-lg">Email ID</span>} rules={[{ required: true, message: 'Email required' }]}>
                                <Input prefix={<UserOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="name@institution.edu" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <Form.Item name="password" label={<span className="font-semibold text-slate-700 text-lg">Password</span>} rules={[{ required: true, message: 'Password required' }]} className="mb-2">
                                <Input.Password prefix={<LockOutlined className="text-slate-400 mr-1 text-lg" />} placeholder="••••••••" className="rounded-xl border-slate-200 hover:border-blue-400 focus:border-blue-500 text-lg py-2" />
                            </Form.Item>

                            <div className="flex justify-end mb-8">
                                <Link to="/forgot-password" size="small" className="text-blue-600 text-[15px] font-bold hover:underline bg-blue-50/50 px-2 py-1 rounded">Forgot Password?</Link>
                            </div>

                            <Form.Item className="mb-0">
                                <Button type="primary" htmlType="submit" loading={loading} block className="bg-blue-600 hover:bg-blue-500 font-bold h-14 text-lg rounded-xl shadow-[0_4px_14px_0_rgba(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] transition-all border-0">
                                    {!loading && <span>Proceed to Dashboard</span>}
                                </Button>
                            </Form.Item>

                            <div className="text-center mt-6">
                                <Text className="text-slate-500 text-lg">Don't have an account? </Text>
                                <Link to="/signup" className="text-blue-600 font-bold hover:underline text-lg">Register Here</Link>
                            </div>
                        </Form>
                    </div>
                    <div className="bg-slate-50/80 backdrop-blur-md border-t border-slate-100 p-4 text-center">
                        <Text className="text-[11px] text-slate-400 font-bold tracking-widest uppercase">Government of Tamil Nadu</Text>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}
