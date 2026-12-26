import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { forgetOneOffConsent } from "@/lib/featureConsent";
import { storedUidNow } from "@/lib/authSession";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let lastUser: string | null | undefined;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      // A late "signed out" while a login is saved again (another tab
      // signed in meanwhile) is stale: follow what's actually stored.
      if (!next && typeof storedUidNow() === "string") {
        void supabase.auth.getSession().then(({ data: { session: saved } }) => setSession(saved));
        return;
      }
      // A one-off AI permission never outlives the sign-in it was given in.
      const uid = next?.user?.id ?? null;
      if (lastUser !== undefined && uid !== lastUser) forgetOneOffConsent();
      lastUser = uid;
      setSession(next);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session: current } }) => {
      setSession(current);
      setLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
