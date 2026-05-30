"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

interface RegisterInput {
  email: string;
  password: string;
}

export async function registerUser(input: RegisterInput) {
  const { email, password } = input;

  if (!email || !password) {
    return { error: "Заполните все поля" };
  }
  if (password.length < 8) {
    return { error: "Пароль должен быть не менее 8 символов" };
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Этот email уже используется" };
  }

  const hash = await bcrypt.hash(password, 12);

  await db.user.create({
    data: {
      email,
      password: hash,
    },
  });

  return { success: true };
}
