import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as Network from 'expo-network';

interface NetworkContextValue {
  isConnected: boolean;
  isChecking: boolean;
  checkConnection: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  const checkConnection = useCallback(async () => {
    setIsChecking(true);
    try {
      const state = await Network.getNetworkStateAsync();
      const online = Boolean(state.isConnected) && state.isInternetReachable !== false;
      setIsConnected(online);
      return online;
    } catch {
      return true;
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkConnection();
    const interval = setInterval(() => {
      void checkConnection();
    }, 15000);
    return () => clearInterval(interval);
  }, [checkConnection]);

  return (
    <NetworkContext.Provider value={{ isConnected, isChecking, checkConnection }}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork deve ser usado dentro de NetworkProvider.');
  return ctx;
}
