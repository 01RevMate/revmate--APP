import { createLovableAuth } from "@lovable.dev/cloud-auth-js";
import { supabase } from "../supabase/client";

// Lovable Cloud's sign-in broker (Google). On the live site the page goes to
// Google and comes back signed in; inside a frame it uses a popup instead and
// the tokens are handed to Supabase here.
const lovableAuth = createLovableAuth();

type SignInOptions = {
  redirect_uri?: string;
  extraParams?: Record<string, string>;
};

export const lovable = {
  auth: {
    signInWithOAuth: async (provider: "google" | "apple", opts?: SignInOptions) => {
      const result = await lovableAuth.signInWithOAuth(provider, {
        ...(opts?.redirect_uri ? { redirect_uri: opts.redirect_uri } : {}),
        extraParams: { ...opts?.extraParams },
      });
      if (result.redirected || result.error) return result;
      try {
        await supabase.auth.setSession(result.tokens);
      } catch (e) {
        return { error: e instanceof Error ? e : new Error(String(e)) };
      }
      return result;
    },
  },
};
