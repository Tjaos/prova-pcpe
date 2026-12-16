export const TARGET_ROLES = ["agente", "escrivao", "delegado"] as const;

export type TargetRole = (typeof TARGET_ROLES)[number];

export const TARGET_ROLE_LABELS: Record<TargetRole, string> = {
  agente: "Agente de Polícia",
  escrivao: "Escrivão de Polícia",
  delegado: "Delegado de Polícia",
};

export function isTargetRole(value: unknown): value is TargetRole {
  return typeof value === "string" && TARGET_ROLES.some((role) => role === value);
}
