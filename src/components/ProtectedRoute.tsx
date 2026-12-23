import { useAuth } from "@/hooks/use-auth";
import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

type ProtectedRouteProps = {
  children: ReactNode;
  allowedRole: "admin" | "prestador" | "admin_or_prestador";
};

export function ProtectedRoute({ children, allowedRole }: ProtectedRouteProps) {
  const { session, rol, cargando } = useAuth();

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/auth" />;
  }

  const isAdmin = rol === "admin";
  const isPrestador = rol === "prestador";

  let authorized = false;
  if (allowedRole === "admin") {
    authorized = isAdmin;
  } else if (allowedRole === "prestador" || allowedRole === "admin_or_prestador") {
    authorized = isAdmin || isPrestador;
  }

  if (!authorized) {
    return <Navigate to={(isAdmin ? "/admin" : isPrestador ? "/panel-prestador" : "/pymes") as any} />;
  }

  return <>{children}</>;
}
