import React, { createContext, useContext, useState, useEffect } from "react";

interface AuthState {
  accountNumber: number | null;
  name: string | null;
}

interface AuthContextType extends AuthState {
  login: (accountNumber: number, name: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    // Try to restore session from session storage (cleared when tab closes)
    const stored = sessionStorage.getItem("bank_session");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return { accountNumber: null, name: null };
      }
    }
    return { accountNumber: null, name: null };
  });

  const login = (accountNumber: number, name: string) => {
    const newState = { accountNumber, name };
    setState(newState);
    sessionStorage.setItem("bank_session", JSON.stringify(newState));
  };

  const logout = () => {
    setState({ accountNumber: null, name: null });
    sessionStorage.removeItem("bank_session");
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        logout,
        isAuthenticated: state.accountNumber !== null,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
