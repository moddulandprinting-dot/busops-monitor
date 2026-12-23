"use client";

import {
  AlertCircle,
  Building2,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Search,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import {
  BUSINESS_ENTITIES,
  ROLE_LABELS,
  type BusinessEntity,
  type Role,
} from "@/lib/constants";
import { initials } from "@/lib/utils";

type ManagedUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  title: string | null;
  entity: BusinessEntity | null;
  departmentId: number | null;
  departmentName: string | null;
  mustChangePassword: boolean;
  isActive: boolean;
  avatarUrl: string | null;
  managedDepartmentIds: number[];
};

type DepartmentOption = {
  id: number;
  name: string;
  code: string;
};

type CredentialInfo = {
  name: string;
  email: string;
  password: string;
};

const roleStyles: Record<"SPV" | "STAFF", string> = {
  SPV: "bg-aei-navy/10 text-aei-navy ring-aei-navy/20",
  STAFF: "bg-slate-50 text-slate-600 ring-slate-200",
};

async function readError(response: Response, fallback: string) {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error ?? fallback;
  } catch {
    return fallback;
  }
}

function DepartmentPicker({
  role,
  departments,
  selected,
  onChange,
}: {
  role: "SPV" | "STAFF";
  departments: DepartmentOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  if (role === "SPV") {
    return (
      <div>
        <span className="field-label">Sub-Dept yang dikelola</span>
        <p className="mb-2 text-[10px] text-slate-400">
          Dept. Business Operation
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {departments.map((department) => {
            const checked = selected.includes(department.id);
            return (
              <label
                key={department.id}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  checked
                    ? "border-aei-navy/30 bg-aei-navy/5 text-aei-navy"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selected, department.id]
                        : selected.filter((id) => id !== department.id),
                    )
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-aei-navy"
                />
                {department.name}
              </label>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="department-select" className="field-label">
        Sub-Dept
      </label>
      <select
        id="department-select"
        value={selected[0] ?? ""}
        onChange={(event) => onChange([Number(event.target.value)])}
        required
        className="select"
      >
        <option value="" disabled>
          Pilih Sub-Dept
        </option>
        {departments.map((department) => (
          <option key={department.id} value={department.id}>
            {department.name}
          </option>
        ))}
      </select>
      <p className="mt-1 text-[10px] text-slate-400">
        Sub-Dept di bawah Dept. Business Operation.
      </p>
    </div>
  );
}

function AddUserForm({
  departments,
  currentRole,
  onCancel,
  onCreated,
}: {
  departments: DepartmentOption[];
  currentRole: Role;
  onCancel: () => void;
  onCreated: (credentials: CredentialInfo) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<"SPV" | "STAFF">("STAFF");
  const [entity, setEntity] = useState<BusinessEntity | "">("");
  const [departmentIds, setDepartmentIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          title,
          role,
          entity: entity || null,
          departmentIds,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        user?: { name: string; email: string };
        temporaryPassword?: string;
      };

      if (!response.ok || !data.user || !data.temporaryPassword) {
        setError(data.error ?? "Gagal menambahkan user.");
        return;
      }

      onCreated({
        name: data.user.name,
        email: data.user.email,
        password: data.temporaryPassword,
      });
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="add-user-name" className="field-label">
            Nama lengkap
          </label>
          <input
            id="add-user-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={100}
            placeholder="Contoh: Andi Saputra"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="add-user-email" className="field-label">
            Email
          </label>
          <input
            id="add-user-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            placeholder="nama@anemone.id atau nama@gmail.com"
            className="input"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="add-user-title" className="field-label">
            Jabatan <span className="font-normal text-ink-400">(opsional)</span>
          </label>
          <input
            id="add-user-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            placeholder="Contoh: Staff Finance"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="add-user-role" className="field-label">
            Role
          </label>
          <select
            id="add-user-role"
            value={role}
            onChange={(event) => {
              const nextRole = event.target.value as "SPV" | "STAFF";
              setRole(nextRole);
              setDepartmentIds((ids) => ids.slice(0, nextRole === "STAFF" ? 1 : undefined));
            }}
            disabled={currentRole === "SPV"}
            className="select"
          >
            <option value="STAFF">Staff</option>
            {currentRole === "HOD" ? <option value="SPV">SPV</option> : null}
          </select>
          {currentRole === "SPV" ? (
            <p className="mt-1 text-[10px] text-ink-400">
              SPV hanya dapat menambahkan Staff.
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="add-user-entity" className="field-label">
          Entitas <span className="font-normal text-ink-400">(AEI / EPIC)</span>
        </label>
        <select
          id="add-user-entity"
          value={entity}
          onChange={(event) => setEntity(event.target.value as BusinessEntity | "")}
          className="select"
        >
          <option value="">Tanpa entitas / belum ditentukan</option>
          {BUSINESS_ENTITIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[10px] text-ink-400">
          Penting untuk memisahkan scorecard Finance Supervisor AEI vs EPIC.
        </p>
      </div>

      <DepartmentPicker
        role={role}
        departments={departments}
        selected={departmentIds}
        onChange={setDepartmentIds}
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
        Password sementara <span className="font-semibold text-slate-700">Anemone123!</span>{" "}
        dibuat otomatis. User wajib membuat password pribadi saat login pertama.
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Batal
        </button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          Buat User
        </button>
      </div>
    </form>
  );
}

function EditUserForm({
  user,
  departments,
  onCancel,
  onSaved,
}: {
  user: ManagedUser;
  departments: DepartmentOption[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(user.name);
  const [title, setTitle] = useState(user.title ?? "");
  const [role, setRole] = useState<"SPV" | "STAFF">(
    user.role === "SPV" ? "SPV" : "STAFF",
  );
  const [entity, setEntity] = useState<BusinessEntity | "">(user.entity ?? "");
  const [departmentIds, setDepartmentIds] = useState<number[]>(
    user.role === "SPV" && user.managedDepartmentIds.length > 0
      ? user.managedDepartmentIds
      : user.departmentId
        ? [user.departmentId]
        : [],
  );
  const [isActive, setIsActive] = useState(user.isActive);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          name,
          title,
          role,
          entity: entity || null,
          departmentIds:
            role === "STAFF" ? departmentIds.slice(0, 1) : departmentIds,
          isActive,
        }),
      });

      if (!response.ok) {
        setError(await readError(response, "Gagal memperbarui user."));
        return;
      }

      onSaved();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
      <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-inset ring-slate-100">
        <p className="text-xs font-semibold text-ink-700">{user.email}</p>
        <p className="mt-0.5 text-[10px] text-ink-400">
          Email tidak dapat diubah dari halaman ini.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-user-name" className="field-label">
            Nama lengkap
          </label>
          <input
            id="edit-user-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={100}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="edit-user-title" className="field-label">
            Jabatan
          </label>
          <input
            id="edit-user-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            className="input"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-user-role" className="field-label">
            Role
          </label>
          <select
            id="edit-user-role"
            value={role}
            onChange={(event) => {
              const nextRole = event.target.value as "SPV" | "STAFF";
              setRole(nextRole);
              setDepartmentIds((ids) =>
                nextRole === "STAFF" ? ids.slice(0, 1) : ids,
              );
            }}
            className="select"
          >
            <option value="STAFF">Staff</option>
            <option value="SPV">SPV</option>
          </select>
        </div>
        <div>
          <label htmlFor="edit-user-entity" className="field-label">
            Entitas
          </label>
          <select
            id="edit-user-entity"
            value={entity}
            onChange={(event) =>
              setEntity(event.target.value as BusinessEntity | "")
            }
            className="select"
          >
            <option value="">Tanpa entitas</option>
            {BUSINESS_ENTITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DepartmentPicker
        role={role}
        departments={departments}
        selected={departmentIds}
        onChange={setDepartmentIds}
      />

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3">
        <span>
          <span className="block text-xs font-semibold text-ink-700">
            Akun aktif
          </span>
          <span className="mt-0.5 block text-[10px] text-ink-400">
            Akun nonaktif tidak dapat login.
          </span>
        </span>
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
          className="h-4 w-4 rounded border-slate-300 accent-brand-600"
        />
      </label>

      {error ? (
        <p className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Batal
        </button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserCheck className="h-4 w-4" />
          )}
          Simpan Perubahan
        </button>
      </div>
    </form>
  );
}

function CredentialModal({
  credential,
  onClose,
}: {
  credential: CredentialInfo | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copyCredential() {
    if (!credential) return;
    try {
      await navigator.clipboard.writeText(
        `Email: ${credential.email}\nPassword sementara: ${credential.password}`,
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal
      open={credential !== null}
      onClose={onClose}
      title="Kredensial Sementara"
      description="Berikan informasi ini kepada user. Password wajib diganti saat login pertama."
      size="sm"
    >
      {credential ? (
        <div className="w-full space-y-4 text-left">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
              User
            </p>
            <p className="mt-1 text-sm font-bold text-ink-900">
              {credential.name}
            </p>
            <p className="text-xs text-ink-500">{credential.email}</p>

            <div className="mt-4 grid gap-2">
              <div className="rounded-lg bg-white p-3 ring-1 ring-inset ring-slate-200">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">
                  Password sementara
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-ink-900">
                  {credential.password}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyCredential}
              className="btn-secondary flex-1"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? "Tersalin" : "Salin Kredensial"}
            </button>
            <button type="button" onClick={onClose} className="btn-primary">
              Selesai
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function UserManagement({
  initialUsers,
  departments,
  currentRole,
}: {
  initialUsers: ManagedUser[];
  departments: DepartmentOption[];
  currentRole: Role;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [resetUser, setResetUser] = useState<ManagedUser | null>(null);
  const [statusUser, setStatusUser] = useState<ManagedUser | null>(null);
  const [credential, setCredential] = useState<CredentialInfo | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isHod = currentRole === "HOD";

  async function refreshUsers() {
    const response = await fetch("/api/users");
    if (!response.ok) return;
    const data = (await response.json()) as { users: ManagedUser[] };
    setUsers(data.users);
  }

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesEntity =
        entityFilter === "all" || user.entity === entityFilter;
      const matchesQuery =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.departmentName ?? "").toLowerCase().includes(query) ||
        (user.entity ?? "").toLowerCase().includes(query);
      return matchesRole && matchesEntity && matchesQuery;
    });
  }, [entityFilter, roleFilter, search, users]);

  const activeCount = users.filter((user) => user.isActive).length;
  const spvCount = users.filter((user) => user.role === "SPV").length;
  const staffCount = users.filter((user) => user.role === "STAFF").length;

  async function confirmReset() {
    if (!resetUser) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const response = await fetch(`/api/users/${resetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset-password" }),
      });
      const data = (await response.json()) as {
        error?: string;
        user?: { name: string; email: string };
        temporaryPassword?: string;
      };
      if (!response.ok || !data.user || !data.temporaryPassword) {
        setActionError(data.error ?? "Gagal mereset password.");
        return;
      }
      setCredential({
        name: data.user.name,
        email: data.user.email,
        password: data.temporaryPassword,
      });
      setResetUser(null);
      await refreshUsers();
    } catch {
      setActionError("Tidak dapat menghubungi server.");
    } finally {
      setActionLoading(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusUser) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const response = await fetch(`/api/users/${statusUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          isActive: !statusUser.isActive,
        }),
      });
      if (!response.ok) {
        setActionError(await readError(response, "Gagal mengubah status akun."));
        return;
      }
      setStatusUser(null);
      await refreshUsers();
    } catch {
      setActionError("Tidak dapat menghubungi server.");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
            Total User
          </p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{users.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
            Akun Aktif
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {activeCount}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
            SPV
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{spvCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
            Staff
          </p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{staffCount}</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink-900">
              <Users className="h-4 w-4 text-brand-600" />
              Daftar Tim & User
            </h2>
            <p className="mt-1 text-xs text-ink-400">
              {isHod
                ? "Kelola seluruh SPV dan Staff lintas Sub-Dept di bawah Dept. Business Operation."
                : "Lihat dan tambahkan Staff pada Sub-Dept yang Anda kelola."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-primary"
          >
            <UserPlus className="h-4 w-4" />
            {isHod ? "Tambah User" : "Tambah Staff"}
          </button>
        </div>

        <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row">
            <div className="relative max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama, email, atau Sub-Dept..."
                className="input h-9 bg-white pl-10 text-xs"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="select h-9 w-full bg-white py-0 text-xs sm:w-36"
            >
              <option value="all">Semua role</option>
              <option value="SPV">SPV</option>
              <option value="STAFF">Staff</option>
            </select>
            <select
              value={entityFilter}
              onChange={(event) => setEntityFilter(event.target.value)}
              className="select h-9 w-full bg-white py-0 text-xs sm:w-36"
            >
              <option value="all">Semua entitas</option>
              {BUSINESS_ENTITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[10px] font-medium text-ink-400">
            {filteredUsers.length} dari {users.length} user
          </p>
        </div>

        {filteredUsers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-head">User</th>
                  <th className="table-head">Role</th>
                  <th className="table-head">Entitas</th>
                  <th className="table-head">Sub-Dept</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Keamanan</th>
                  {isHod ? (
                    <th className="table-head text-right">Aksi</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const managedNames = user.managedDepartmentIds
                    .map(
                      (id) =>
                        departments.find((department) => department.id === id)
                          ?.name,
                    )
                    .filter(Boolean);
                  return (
                    <tr
                      key={user.id}
                      onClick={
                        isHod ? () => setEditingUser(user) : undefined
                      }
                      className={`transition-colors hover:bg-slate-50/60 ${
                        isHod ? "cursor-pointer" : ""
                      }`}
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={user.name}
                            initials={initials(user.name)}
                            src={user.avatarUrl}
                            size="sm"
                          />
                          <div>
                            <p className="text-xs font-semibold text-ink-800">
                              {user.name}
                            </p>
                            <p className="text-[10px] text-ink-400">
                              {user.email}
                            </p>
                            {user.title ? (
                              <p className="text-[10px] text-ink-400">
                                {user.title}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span
                          className={`pill ${roleStyles[user.role === "SPV" ? "SPV" : "STAFF"]}`}
                        >
                          {ROLE_LABELS[user.role]}
                        </span>
                      </td>
                      <td className="table-cell">
                        {user.entity ? (
                          <span
                            className={`pill ${
                              user.entity === "AEI"
                                ? "bg-sky-50 text-sky-700 ring-sky-200"
                                : "bg-violet-50 text-violet-700 ring-violet-200"
                            }`}
                          >
                            {user.entity}
                          </span>
                        ) : (
                          <span className="text-xs text-ink-300">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <p className="text-xs font-medium text-ink-700">
                          {user.role === "SPV" && managedNames.length > 0
                            ? managedNames.join(", ")
                            : (user.departmentName ?? "—")}
                        </p>
                      </td>
                      <td className="table-cell">
                        <span
                          className={`pill ${
                            user.isActive
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-rose-50 text-rose-700 ring-rose-200"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {user.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="table-cell">
                        {user.mustChangePassword ? (
                          <span className="pill bg-amber-50 text-amber-700 ring-amber-200">
                            <KeyRound className="h-3 w-3" />
                            Perlu ganti password
                          </span>
                        ) : (
                          <span className="pill bg-slate-50 text-slate-600 ring-slate-200">
                            <ShieldCheck className="h-3 w-3" />
                            Password personal
                          </span>
                        )}
                      </td>
                      {isHod ? (
                        <td className="table-cell">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setEditingUser(user);
                              }}
                              className="rounded-lg p-2 text-ink-400 transition hover:bg-slate-100 hover:text-brand-600"
                              title="Edit user"
                              aria-label={`Edit ${user.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setActionError(null);
                                setResetUser(user);
                              }}
                              className="rounded-lg p-2 text-ink-400 transition hover:bg-amber-50 hover:text-amber-600"
                              title="Reset password"
                              aria-label={`Reset password ${user.name}`}
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setActionError(null);
                                setStatusUser(user);
                              }}
                              className={`rounded-lg p-2 transition ${
                                user.isActive
                                  ? "text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                                  : "text-ink-400 hover:bg-emerald-50 hover:text-emerald-600"
                              }`}
                              title={
                                user.isActive ? "Nonaktifkan akun" : "Aktifkan akun"
                              }
                              aria-label={`${user.isActive ? "Nonaktifkan" : "Aktifkan"} ${user.name}`}
                            >
                              {user.isActive ? (
                                <UserX className="h-3.5 w-3.5" />
                              ) : (
                                <UserCheck className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : users.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Users}
              title="Belum ada anggota tim"
              description={
                isHod
                  ? "Tambahkan SPV atau Staff melalui tombol Tambah User untuk mulai mengelola tim."
                  : "Tambahkan Staff pada Sub-Dept yang Anda kelola melalui tombol Tambah Staff."
              }
            />
          </div>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={UserCog}
              title="Tidak ada user yang cocok"
              description="Ubah kata kunci atau filter role untuk melihat user lainnya."
            />
          </div>
        )}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={isHod ? "Tambah User Baru" : "Tambah Staff Baru"}
        description="User baru akan mendapat password sementara dan wajib menggantinya saat login pertama."
        size="md"
      >
        {addOpen ? (
          <AddUserForm
            departments={departments}
            currentRole={currentRole}
            onCancel={() => setAddOpen(false)}
            onCreated={(credentials) => {
              setAddOpen(false);
              setCredential(credentials);
              void refreshUsers();
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={editingUser !== null}
        onClose={() => setEditingUser(null)}
        title="Edit Profil User"
        description="Perbarui role, Sub-Dept, jabatan, atau status akun."
        size="md"
      >
        {editingUser ? (
          <EditUserForm
            key={editingUser.id}
            user={editingUser}
            departments={departments}
            onCancel={() => setEditingUser(null)}
            onSaved={() => {
              setEditingUser(null);
              void refreshUsers();
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={resetUser !== null}
        onClose={() => setResetUser(null)}
        title="Reset Password"
        description={
          resetUser
            ? `Password ${resetUser.name} akan direset ke password sementara.`
            : undefined
        }
        size="sm"
      >
        <div className="w-full space-y-4 text-left">
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-200">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
            User harus membuat password pribadi baru setelah login berikutnya.
          </div>
          {actionError ? (
            <p className="text-xs font-medium text-rose-600">{actionError}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetUser(null)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmReset}
              disabled={actionLoading}
              className="btn-primary"
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Reset Password
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={statusUser !== null}
        onClose={() => setStatusUser(null)}
        title={statusUser?.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"}
        description={
          statusUser
            ? `${statusUser.name} akan ${
                statusUser.isActive ? "kehilangan akses login" : "dapat login kembali"
              } setelah perubahan ini.`
            : undefined
        }
        size="sm"
      >
        <div className="w-full space-y-4 text-left">
          {actionError ? (
            <p className="text-xs font-medium text-rose-600">{actionError}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusUser(null)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmStatusChange}
              disabled={actionLoading}
              className={statusUser?.isActive ? "btn-danger" : "btn-primary"}
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : statusUser?.isActive ? (
                <UserX className="h-4 w-4" />
              ) : (
                <UserCheck className="h-4 w-4" />
              )}
              {statusUser?.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </div>
        </div>
      </Modal>

      <CredentialModal
        credential={credential}
        onClose={() => setCredential(null)}
      />

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-[11px] leading-relaxed text-ink-500">
        <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
        {isHod
          ? "HOD dapat mengelola seluruh Sub-Dept di bawah Dept. Business Operation. Perubahan role SPV akan memperbarui cakupan Sub-Dept-nya."
          : "Akses SPV dibatasi pada Sub-Dept yang tercatat di pemetaan SPV. Hubungi HOD untuk perubahan role atau status akun."}
        <Mail className="ml-auto mt-0.5 hidden h-4 w-4 shrink-0 text-ink-300 sm:block" />
      </div>
    </div>
  );
}
