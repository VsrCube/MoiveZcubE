import React from "react";
import AuthLayout from "./AuthLayout";
import AuthForm from "./AuthForm";

export default function Login() {
  return (
    <AuthLayout mode="login" role="user">
      <AuthForm mode="login" role="user" />
    </AuthLayout>
  );
}

