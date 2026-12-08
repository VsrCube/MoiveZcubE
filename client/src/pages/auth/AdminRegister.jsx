import React from "react";
import AuthLayout from "./AuthLayout";
import AuthForm from "./AuthForm";

export default function AdminRegister() {
  return (
    <AuthLayout mode="register" role="admin">
      <AuthForm mode="register" role="admin" />
    </AuthLayout>
  );
}

