/**
 * Network Service
 * 
 * İnternet bağlantısı durumunu izler ve
 * bağlantı değişikliklerini subscribers'a bildirir.
 */

import NetInfo, { NetInfoState, NetInfoSubscription } from '@react-native-community/netinfo';
import { syncManager } from './offlineSync';

export type NetworkStatus = 'online' | 'offline' | 'unknown';

export interface NetworkState {
    isConnected: boolean;
    isInternetReachable: boolean | null;
    type: string;
    status: NetworkStatus;
}

type NetworkListener = (state: NetworkState) => void;

class NetworkService {
    private listeners: Set<NetworkListener> = new Set();
    private unsubscribe: NetInfoSubscription | null = null;
    private currentState: NetworkState = {
        isConnected: false,
        isInternetReachable: null,
        type: 'unknown',
        status: 'unknown',
    };
    private autoSyncEnabled: boolean = true;

    /**
     * Network izlemeyi başlatır
     */
    async start(): Promise<void> {
        // İlk durumu al
        const initialState = await NetInfo.fetch();
        this.updateState(initialState);

        // Değişiklikleri dinle
        this.unsubscribe = NetInfo.addEventListener((state) => {
            const wasOffline = !this.currentState.isConnected;
            this.updateState(state);

            // Offline'dan online'a geçiş - otomatik senkronizasyon
            if (wasOffline && state.isConnected && this.autoSyncEnabled) {
                console.log('📶 Bağlantı yeniden kuruldu, senkronizasyon başlatılıyor...');
                this.triggerSync();
            }
        });

        console.log('🌐 Network Service başlatıldı:', this.currentState.status);
    }

    /**
     * Network izlemeyi durdurur
     */
    stop(): void {
        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }
        this.listeners.clear();
        console.log('🌐 Network Service durduruldu');
    }

    /**
     * Mevcut network durumunu döndürür
     */
    getState(): NetworkState {
        return { ...this.currentState };
    }

    /**
     * İnternet bağlantısı var mı?
     */
    isOnline(): boolean {
        return this.currentState.isConnected && this.currentState.isInternetReachable !== false;
    }

    /**
     * Otomatik senkronizasyonu etkinleştir/devre dışı bırak
     */
    setAutoSync(enabled: boolean): void {
        this.autoSyncEnabled = enabled;
    }

    /**
     * Network durumu değişikliklerini dinle
     */
    subscribe(listener: NetworkListener): () => void {
        this.listeners.add(listener);
        // İlk durumu hemen bildir
        listener(this.currentState);

        return () => {
            this.listeners.delete(listener);
        };
    }

    /**
     * Manuel senkronizasyon tetikle
     */
    async triggerSync(): Promise<void> {
        if (!this.isOnline()) {
            console.log('⚠️ Senkronizasyon başarısız: Çevrimdışı');
            return;
        }

        try {
            await syncManager.syncAll();
        } catch (error) {
            console.error('❌ Senkronizasyon hatası:', error);
        }
    }

    private updateState(netInfoState: NetInfoState): void {
        const isConnected = netInfoState.isConnected ?? false;
        const isInternetReachable = netInfoState.isInternetReachable;

        let status: NetworkStatus = 'unknown';
        if (isConnected && isInternetReachable !== false) {
            status = 'online';
        } else if (!isConnected) {
            status = 'offline';
        }

        this.currentState = {
            isConnected,
            isInternetReachable,
            type: netInfoState.type,
            status,
        };

        // Tüm dinleyicileri bilgilendir
        this.listeners.forEach((listener) => {
            listener(this.currentState);
        });
    }
}

export const networkService = new NetworkService();

/**
 * React Hook: Network durumunu izle
 */
import { useState, useEffect } from 'react';

export function useNetworkStatus(): NetworkState {
    const [state, setState] = useState<NetworkState>(networkService.getState());

    useEffect(() => {
        const unsubscribe = networkService.subscribe(setState);
        return unsubscribe;
    }, []);

    return state;
}

/**
 * React Hook: Online mı?
 */
export function useIsOnline(): boolean {
    const state = useNetworkStatus();
    return state.isConnected && state.isInternetReachable !== false;
}
