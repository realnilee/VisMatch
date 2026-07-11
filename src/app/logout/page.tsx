"use client";

import { useEffect, useRef } from "react";
import { logoutAction } from "@/server/actions/logout";

export default function LogoutPage() {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // requestSubmit() triggers React's form action handler (unlike .submit())
    formRef.current?.requestSubmit();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#0A0A14" }}>
      <form ref={formRef} action={logoutAction} style={{ display: "none" }}>
        <button type="submit" />
      </form>
      <p className="text-gray-400 text-sm">Выход...</p>
    </div>
  );
}
