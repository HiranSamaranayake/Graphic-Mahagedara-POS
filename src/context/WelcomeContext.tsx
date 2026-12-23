import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

const COMPANY_WELCOME_STORAGE_KEY = 'gm_company_welcome_shown';

interface StaffWelcomeState {
  active: boolean;
  runId: number;
}

interface WelcomeContextType {
  showCompanyWelcome: boolean;
  staffWelcome: StaffWelcomeState;
  completeCompanyWelcome: () => void;
  triggerStaffWelcome: () => void;
  completeStaffWelcome: () => void;
  clearStaffWelcome: () => void;
}

const WelcomeContext = createContext<WelcomeContextType | undefined>(undefined);

const hasSeenCompanyWelcome = (): boolean => {
  try {
    return window.sessionStorage.getItem(COMPANY_WELCOME_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const markCompanyWelcomeSeen = (): void => {
  try {
    window.sessionStorage.setItem(COMPANY_WELCOME_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors (e.g. restricted private browsing modes)
  }
};

export const WelcomeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [showCompanyWelcome, setShowCompanyWelcome] = useState<boolean>(
    () => !hasSeenCompanyWelcome()
  );
  const [staffWelcome, setStaffWelcome] = useState<StaffWelcomeState>({
    active: false,
    runId: 0,
  });

  const completeCompanyWelcome = useCallback(() => {
    markCompanyWelcomeSeen();
    setShowCompanyWelcome(false);
  }, []);

  const triggerStaffWelcome = useCallback(() => {
    markCompanyWelcomeSeen();
    setShowCompanyWelcome(false);
    setStaffWelcome((prev) => ({
      active: true,
      runId: prev.runId + 1,
    }));
  }, []);

  const completeStaffWelcome = useCallback(() => {
    setStaffWelcome((prev) => ({
      ...prev,
      active: false,
    }));
  }, []);

  const clearStaffWelcome = useCallback(() => {
    setStaffWelcome((prev) => ({
      ...prev,
      active: false,
    }));
  }, []);

  return (
    <WelcomeContext.Provider
      value={{
        showCompanyWelcome,
        staffWelcome,
        completeCompanyWelcome,
        triggerStaffWelcome,
        completeStaffWelcome,
        clearStaffWelcome,
      }}
    >
      {children}
    </WelcomeContext.Provider>
  );
};

export const useWelcome = (): WelcomeContextType => {
  const context = useContext(WelcomeContext);
  if (!context) {
    throw new Error('useWelcome must be used within a WelcomeProvider');
  }
  return context;
};
