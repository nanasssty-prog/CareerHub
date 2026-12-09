const ROLE_META = {
  employee: { label: "Соискатель", cls: "bg-primary-subtle text-primary-emphasis" },
  employer: { label: "Работодатель", cls: "bg-success-subtle text-success-emphasis" },
  admin: { label: "Администратор", cls: "bg-danger-subtle text-danger-emphasis" },
};

export default function RoleBadge({ role }) {
  const meta = ROLE_META[role] || {
    label: role || "Участник",
    cls: "bg-secondary-subtle text-secondary-emphasis",
  };
  return <span className={`badge rounded-pill ${meta.cls}`}>{meta.label}</span>;
}
