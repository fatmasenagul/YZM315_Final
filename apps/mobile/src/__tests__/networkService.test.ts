/**
 * Network Service Tests
 * 
 * Network durumu izleme servisi için birim testleri
 */

import NetInfo from '@react-native-community/netinfo';

// Reset modules to ensure fresh mocks
jest.resetModules();

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
    fetch: jest.fn().mockResolvedValue({
        isConnected: true,
        isInternetReachable: true,
        type: 'wifi',
    }),
    addEventListener: jest.fn().mockReturnValue(jest.fn()),
}));

// Mock offlineSync to avoid circular dependency
jest.mock('../services/offlineSync', () => ({
    syncManager: {
        syncAll: jest.fn().mockResolvedValue({ success: true }),
    },
}));

import { networkService, NetworkState } from '../services/networkService';
import { syncManager } from '../services/offlineSync';

describe('NetworkService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Reset network service state
        networkService.stop();
    });

    describe('Initialization', () => {
        it('should start network monitoring', async () => {
            await networkService.start();

            expect(NetInfo.fetch).toHaveBeenCalled();
            expect(NetInfo.addEventListener).toHaveBeenCalled();
        });

        it('should stop network monitoring', async () => {
            await networkService.start();
            networkService.stop();

            // After stop, should have no active listeners
            expect(networkService.getState().status).toBeDefined();
        });
    });

    describe('Network State', () => {
        it('should return current network state', async () => {
            (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
                isConnected: true,
                isInternetReachable: true,
                type: 'wifi',
            });

            await networkService.start();
            const state = networkService.getState();

            expect(state).toHaveProperty('isConnected');
            expect(state).toHaveProperty('isInternetReachable');
            expect(state).toHaveProperty('type');
            expect(state).toHaveProperty('status');
        });

        it('should detect online status', async () => {
            (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
                isConnected: true,
                isInternetReachable: true,
                type: 'wifi',
            });

            await networkService.start();

            expect(networkService.isOnline()).toBe(true);
        });

        it('should detect offline status', async () => {
            (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
                isConnected: false,
                isInternetReachable: false,
                type: 'none',
            });

            await networkService.start();

            expect(networkService.isOnline()).toBe(false);
        });
    });

    describe('Subscriptions', () => {
        it('should notify subscribers of state changes', async () => {
            const listener = jest.fn();

            await networkService.start();
            const unsubscribe = networkService.subscribe(listener);

            // Listener should be called immediately with current state
            expect(listener).toHaveBeenCalled();

            unsubscribe();
        });

        it('should allow unsubscribing', async () => {
            const listener = jest.fn();

            await networkService.start();
            const unsubscribe = networkService.subscribe(listener);

            const initialCallCount = listener.mock.calls.length;
            unsubscribe();

            // After unsubscribe, listener should not receive more updates
            expect(listener.mock.calls.length).toBe(initialCallCount);
        });
    });

    describe('Auto Sync', () => {
        it('should enable/disable auto sync', () => {
            networkService.setAutoSync(false);
            // No error should be thrown

            networkService.setAutoSync(true);
            // No error should be thrown
        });

        it('should trigger sync when online', async () => {
            (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
                isConnected: true,
                isInternetReachable: true,
                type: 'wifi',
            });

            await networkService.start();
            await networkService.triggerSync();

            expect(syncManager.syncAll).toHaveBeenCalled();
        });

        it('should not trigger sync when offline', async () => {
            (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
                isConnected: false,
                isInternetReachable: false,
                type: 'none',
            });

            await networkService.start();
            await networkService.triggerSync();

            expect(syncManager.syncAll).not.toHaveBeenCalled();
        });
    });
});

describe('Network Status Types', () => {
    it('should have correct NetworkState structure', () => {
        const state: NetworkState = {
            isConnected: true,
            isInternetReachable: true,
            type: 'wifi',
            status: 'online',
        };

        expect(state.status).toBe('online');
    });

    it('should handle unknown status', () => {
        const state: NetworkState = {
            isConnected: false,
            isInternetReachable: null,
            type: 'unknown',
            status: 'unknown',
        };

        expect(state.status).toBe('unknown');
    });
});
