import React from "react";
import AuthLayout from "./AuthLayout";
import AuthForm from "./AuthForm";

export default function Register() {
  return (
    <AuthLayout mode="register" role="user">
      <AuthForm mode="register" role="user" />
    </AuthLayout>
  );
}

