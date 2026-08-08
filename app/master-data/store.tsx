"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  CORPORATIONS_SEED,
  ROLES_SEED,
  USERS_SEED,
  type MasterCorporation,
  type MasterRole,
  type MasterUser,
  type RecordStatus,
} from "@/lib/master-data";

/**
 * In-memory store for the Master Data screens.
 *
 * There is no backend behind these pages yet, so every "save" mutates this
 * state and nothing else. It lives in a context mounted at the /master-data
 * layout so an edit made in a dialog is still there after navigating to the
 * role editor or a corporation detail page; a page-local useState would lose
 * it on the first <Link> click. Reloading the browser resets everything back
 * to the seed data, which is the intended behaviour for a prototype.
 */

type UserDraft = Omit<MasterUser, "id" | "createdAt" | "lastLoginAt">;
type RoleDraft = Omit<MasterRole, "id" | "createdAt" | "isSystem">;
type CorporationDraft = Omit<MasterCorporation, "id" | "createdAt">;

interface MasterDataValue {
  users: MasterUser[];
  roles: MasterRole[];
  corporations: MasterCorporation[];

  createUser: (draft: UserDraft) => void;
  updateUser: (id: string, draft: UserDraft) => void;
  deleteUser: (id: string) => void;
  setUserStatus: (id: string, status: RecordStatus) => void;

  createRole: (draft: RoleDraft) => string;
  updateRole: (id: string, draft: RoleDraft) => void;
  duplicateRole: (id: string, name: string) => string;
  deleteRole: (id: string) => void;

  createCorporation: (draft: CorporationDraft) => void;
  updateCorporation: (id: string, draft: CorporationDraft) => void;
  deleteCorporation: (id: string) => void;

  /** Restore the seed data — used by the "reset sample data" control. */
  reset: () => void;
}

const MasterDataContext = createContext<MasterDataValue | null>(null);

/** Ids are only ever minted inside event handlers, so this never runs on the server. */
function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function MasterDataProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<MasterUser[]>(USERS_SEED);
  const [roles, setRoles] = useState<MasterRole[]>(ROLES_SEED);
  const [corporations, setCorporations] =
    useState<MasterCorporation[]>(CORPORATIONS_SEED);

  const createUser = useCallback((draft: UserDraft) => {
    setUsers((prev) => [
      {
        ...draft,
        id: newId("user"),
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      },
      ...prev,
    ]);
  }, []);

  const updateUser = useCallback((id: string, draft: UserDraft) => {
    setUsers((prev) =>
      prev.map((user) => (user.id === id ? { ...user, ...draft } : user)),
    );
  }, []);

  const deleteUser = useCallback((id: string) => {
    setUsers((prev) => prev.filter((user) => user.id !== id));
  }, []);

  const setUserStatus = useCallback((id: string, status: RecordStatus) => {
    setUsers((prev) =>
      prev.map((user) => (user.id === id ? { ...user, status } : user)),
    );
  }, []);

  const createRole = useCallback((draft: RoleDraft) => {
    const id = newId("role");
    setRoles((prev) => [
      { ...draft, id, isSystem: false, createdAt: new Date().toISOString() },
      ...prev,
    ]);
    return id;
  }, []);

  const updateRole = useCallback((id: string, draft: RoleDraft) => {
    setRoles((prev) =>
      prev.map((role) => (role.id === id ? { ...role, ...draft } : role)),
    );
  }, []);

  const duplicateRole = useCallback((id: string, name: string) => {
    const copyId = newId("role");
    setRoles((prev) => {
      const source = prev.find((role) => role.id === id);
      if (!source) return prev;
      const index = prev.indexOf(source);
      const copy: MasterRole = {
        ...source,
        id: copyId,
        name,
        // A duplicate is always editable, even when copied from a built-in role.
        isSystem: false,
        permissions: structuredClone(source.permissions),
        createdAt: new Date().toISOString(),
      };
      return [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)];
    });
    return copyId;
  }, []);

  const deleteRole = useCallback((id: string) => {
    setRoles((prev) => prev.filter((role) => role.id !== id));
  }, []);

  const createCorporation = useCallback((draft: CorporationDraft) => {
    setCorporations((prev) => [
      { ...draft, id: newId("corp"), createdAt: new Date().toISOString() },
      ...prev,
    ]);
  }, []);

  const updateCorporation = useCallback((id: string, draft: CorporationDraft) => {
    setCorporations((prev) =>
      prev.map((corp) => (corp.id === id ? { ...corp, ...draft } : corp)),
    );
  }, []);

  const deleteCorporation = useCallback((id: string) => {
    setCorporations((prev) => prev.filter((corp) => corp.id !== id));
    // Users keep existing, they just lose the link — the same thing a real
    // "ON DELETE SET NULL" would do.
    setUsers((prev) =>
      prev.map((user) =>
        user.corporationId === id ? { ...user, corporationId: null } : user,
      ),
    );
  }, []);

  const reset = useCallback(() => {
    setUsers(USERS_SEED);
    setRoles(ROLES_SEED);
    setCorporations(CORPORATIONS_SEED);
  }, []);

  const value = useMemo<MasterDataValue>(
    () => ({
      users,
      roles,
      corporations,
      createUser,
      updateUser,
      deleteUser,
      setUserStatus,
      createRole,
      updateRole,
      duplicateRole,
      deleteRole,
      createCorporation,
      updateCorporation,
      deleteCorporation,
      reset,
    }),
    [
      users,
      roles,
      corporations,
      createUser,
      updateUser,
      deleteUser,
      setUserStatus,
      createRole,
      updateRole,
      duplicateRole,
      deleteRole,
      createCorporation,
      updateCorporation,
      deleteCorporation,
      reset,
    ],
  );

  return (
    <MasterDataContext.Provider value={value}>{children}</MasterDataContext.Provider>
  );
}

export function useMasterData() {
  const ctx = useContext(MasterDataContext);
  if (!ctx) {
    throw new Error("useMasterData must be used inside <MasterDataProvider>");
  }
  return ctx;
}
