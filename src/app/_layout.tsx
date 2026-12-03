import { AuthProvider, useAuth } from "@/lib/auth";
import { Href, Slot, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";

const PUBLIC = ["welcome", "login", "register"];

// Sends signed-out users to /welcome, and signed-in users to their own side of the app.
function Gate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const group = segments[0] as string | undefined;

    if (!user) {
      if (!group || !PUBLIC.includes(group)) router.replace("/welcome" as Href);
      return;
    }
    const mine = user.role === "technician" ? "(technician)" : "(customer)";
    if (group !== mine) router.replace(`/${mine}` as Href);
  }, [user, loading, segments]);

  return <Slot />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
