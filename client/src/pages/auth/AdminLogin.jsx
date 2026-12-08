import React from "react";
import AuthLayout from "./AuthLayout";
import AuthForm from "./AuthForm";

export default function AdminLogin() {
  return (
    <AuthLayout mode="login" role="admin">
      <AuthForm mode="login" role="admin" />
    </AuthLayout>
  );
}

