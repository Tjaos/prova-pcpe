import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail valido"),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres"),
});

export const signUpSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Informe seu nome"),
  role: z.enum(["agente", "delegado"]),
});
