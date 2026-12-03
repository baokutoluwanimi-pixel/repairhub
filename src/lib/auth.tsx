import { api } from "@/lib/api";
import { Role, User } from "@/types";
import * as SecureStore from "expo-secure-store";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

type AuthState = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: { name: string; email: string; phone: string; password: string; role: Role }) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

async function persist(token: string, user: User) {
  await SecureStore.setItemAsync("token", token);
  await SecureStore.setItemAsync("user", JSON.stringify(user));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync("user");
        if (saved) setUser(JSON.parse(saved));
      } catch {}
      setLoading(false);
    })();
  }, []);

  const value: AuthState = {
    user,
    loading,
    async signIn(email, password) {
      const res = await api.login(email.trim(), password);
      await persist(res.token, res.user);
      setUser(res.user);
    },
    async signUp(input) {
      const res = await api.register({ ...input, email: input.email.trim() });
      await persist(res.token, res.user);
      setUser(res.user);
    },
    async signOut() {
      await SecureStore.deleteItemAsync("token");
      await SecureStore.deleteItemAsync("user");
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
