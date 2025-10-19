import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    // Backend base URL
    const BASE_URL = 'http://localhost:5000';

    const toggleForm = () => {
        setError('');
        setIsLogin(!isLogin);
        setFormData({ fullName: '', email: '', password: '', confirmPassword: '' });
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!isLogin && formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        try {
            const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
            const payload = isLogin
                ? { email: formData.email, password: formData.password }
                : { fullName: formData.fullName, email: formData.email, password: formData.password };

            const res = await axios.post(`${BASE_URL}${endpoint}`, payload);

            if (res.data.success) {
                // Save token (or user info) if backend returns it
                localStorage.setItem('token', res.data.token);
                navigate('/'); // Navigate to Home page
            } else {
                setError(res.data.message || 'Authentication failed');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
        }
    };

    return (
        <main className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-2xl">
                <h1 className="text-4xl font-bold text-gray-800 text-center">
                    {isLogin ? 'Welcome Back!' : 'Create Account'}
                </h1>

                {error && <p className="text-red-500 text-center">{error}</p>}

                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    {!isLogin && (
                        <input
                            type="text"
                            name="fullName"
                            placeholder="Full Name"
                            value={formData.fullName}
                            onChange={handleChange}
                            required
                            className="w-full py-3 px-4 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    )}

                    <input
                        type="email"
                        name="email"
                        placeholder="Email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="w-full py-3 px-4 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        className="w-full py-3 px-4 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />

                    {!isLogin && (
                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Confirm Password"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                            className="w-full py-3 px-4 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    )}

                    <button
                        type="submit"
                        className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                        {isLogin ? 'Sign In' : 'Sign Up'}
                    </button>
                </form>

                <p className="text-center text-gray-600 mt-4">
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}
                    <button onClick={toggleForm} className="ml-2 text-blue-600 hover:text-blue-500 font-medium">
                        {isLogin ? 'Sign Up' : 'Sign In'}
                    </button>
                </p>
            </div>
        </main>
    );
}

export default AuthPage;