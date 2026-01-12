/**
 * Auth Store Tests
 * 
 * Zustand authentication store için birim testleri
 */

import { act, renderHook } from '@testing-library/react-native';

// Mock API module
jest.mock('../services/api', () => ({
    api: {
        post: jest.fn(),
        get: jest.fn(),
        setAuthToken: jest.fn(),
    },
}));

// Mock SecureStore
jest.mock('expo-secure-store', () => ({
    setItemAsync: jest.fn().mockResolvedValue(undefined),
    getItemAsync: jest.fn().mockResolvedValue(null),
    deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';
import * as SecureStore from 'expo-secure-store';

describe('AuthStore', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Reset store state
        useAuthStore.setState({
            user: null,
            isAuthenticated: false,
            isLoading: false,
        });
    });

    describe('Initial State', () => {
        it('should have correct initial state', () => {
            const { result } = renderHook(() => useAuthStore());

            expect(result.current.user).toBeNull();
            expect(result.current.isAuthenticated).toBe(false);
            expect(result.current.isLoading).toBe(false);
        });
    });

    describe('Login', () => {
        it('should login successfully', async () => {
            const mockUser = {
                id: '1',
                email: 'test@example.com',
                firstName: 'Test',
                lastName: 'User',
                role: 'student',
            };

            (api.post as jest.Mock).mockResolvedValueOnce({
                data: {
                    accessToken: 'access-token',
                    refreshToken: 'refresh-token',
                    user: mockUser,
                },
            });

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.login('test@example.com', 'password123');
            });

            expect(result.current.isAuthenticated).toBe(true);
            expect(result.current.user).toEqual(mockUser);
            expect(SecureStore.setItemAsync).toHaveBeenCalledWith('accessToken', 'access-token');
            expect(SecureStore.setItemAsync).toHaveBeenCalledWith('refreshToken', 'refresh-token');
            expect(api.setAuthToken).toHaveBeenCalledWith('access-token');
        });

        it('should handle login failure', async () => {
            (api.post as jest.Mock).mockRejectedValueOnce(new Error('Invalid credentials'));

            const { result } = renderHook(() => useAuthStore());

            await expect(
                act(async () => {
                    await result.current.login('test@example.com', 'wrongpassword');
                })
            ).rejects.toThrow('Invalid credentials');

            expect(result.current.isAuthenticated).toBe(false);
            expect(result.current.user).toBeNull();
        });

        it('should set loading state during login', async () => {
            (api.post as jest.Mock).mockImplementation(
                () => new Promise((resolve) => setTimeout(() => resolve({ data: {} }), 100))
            );

            const { result } = renderHook(() => useAuthStore());

            const loginPromise = act(async () => {
                await result.current.login('test@example.com', 'password');
            });

            // Loading should be true while request is in progress
            expect(result.current.isLoading).toBe(true);

            await loginPromise;
        });
    });

    describe('Register', () => {
        it('should register successfully', async () => {
            (api.post as jest.Mock).mockResolvedValueOnce({ data: {} });

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.register({
                    email: 'new@example.com',
                    password: 'password123',
                    firstName: 'New',
                    lastName: 'User',
                });
            });

            expect(api.post).toHaveBeenCalledWith('/auth/register', {
                email: 'new@example.com',
                password: 'password123',
                firstName: 'New',
                lastName: 'User',
            });
        });

        it('should handle registration failure', async () => {
            (api.post as jest.Mock).mockRejectedValueOnce(new Error('Email already exists'));

            const { result } = renderHook(() => useAuthStore());

            await expect(
                act(async () => {
                    await result.current.register({
                        email: 'existing@example.com',
                        password: 'password123',
                        firstName: 'Test',
                        lastName: 'User',
                    });
                })
            ).rejects.toThrow('Email already exists');
        });
    });

    describe('Logout', () => {
        it('should logout successfully', async () => {
            // Set initial authenticated state
            useAuthStore.setState({
                user: { id: '1', email: 'test@example.com', firstName: 'Test', lastName: 'User', role: 'student' },
                isAuthenticated: true,
            });

            (api.post as jest.Mock).mockResolvedValueOnce({});

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.logout();
            });

            expect(result.current.isAuthenticated).toBe(false);
            expect(result.current.user).toBeNull();
            expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('accessToken');
            expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refreshToken');
            expect(api.setAuthToken).toHaveBeenCalledWith(null);
        });

        it('should logout even if API call fails', async () => {
            useAuthStore.setState({
                user: { id: '1', email: 'test@example.com', firstName: 'Test', lastName: 'User', role: 'student' },
                isAuthenticated: true,
            });

            (api.post as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.logout();
            });

            // Should still clear local state even if API fails
            expect(result.current.isAuthenticated).toBe(false);
            expect(result.current.user).toBeNull();
        });
    });

    describe('Check Auth', () => {
        it('should restore session from stored token', async () => {
            const mockUser = {
                id: '1',
                email: 'test@example.com',
                firstName: 'Test',
                lastName: 'User',
                role: 'student',
            };

            (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('stored-token');
            (api.get as jest.Mock).mockResolvedValueOnce({ data: mockUser });

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.checkAuth();
            });

            expect(result.current.isAuthenticated).toBe(true);
            expect(result.current.user).toEqual(mockUser);
            expect(api.setAuthToken).toHaveBeenCalledWith('stored-token');
        });

        it('should not authenticate if no stored token', async () => {
            (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce(null);

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.checkAuth();
            });

            expect(result.current.isAuthenticated).toBe(false);
        });

        it('should clear tokens if API validation fails', async () => {
            (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('expired-token');
            (api.get as jest.Mock).mockRejectedValueOnce(new Error('Token expired'));

            const { result } = renderHook(() => useAuthStore());

            await act(async () => {
                await result.current.checkAuth();
            });

            expect(result.current.isAuthenticated).toBe(false);
            expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('accessToken');
            expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refreshToken');
        });
    });
});
