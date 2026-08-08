/**
 * Static sample data for the Master Data screens.
 *
 * Nothing here touches the database — these screens are UI only, exactly like
 * the first pass of the game screens was. The shapes below are the fields the
 * eventual backend would need; see the summary in the README for which of them
 * are assumptions rather than confirmed requirements.
 *
 * Timestamps are fixed ISO strings rather than `Date.now()` offsets so the
 * server-rendered and client-rendered markup always agree.
 */

/* -------------------------------------------------------------------------- */
/* Menus — the permission matrix is generated from this tree                   */
/* -------------------------------------------------------------------------- */

export interface MenuNode {
  /** Stable key used in Role.permissions and in the i18n lookup. */
  id: string;
  href: string;
  children?: MenuNode[];
}

/**
 * Every page in the app, in navigation order. The role editor renders one row
 * per node (nested rows for children), so adding a page here automatically
 * adds it to the permission matrix.
 */
export const MENU_TREE: MenuNode[] = [
  { id: "home", href: "/" },
  { id: "games", href: "/games" },
  { id: "newGame", href: "/setup" },
  {
    id: "play",
    href: "/game",
    children: [
      { id: "gameTable", href: "/game" },
      { id: "merger", href: "/game/merger" },
      { id: "end", href: "/game/end" },
    ],
  },
  {
    id: "reference",
    href: "/rules",
    children: [
      { id: "rules", href: "/rules" },
      { id: "infoCard", href: "/rules/info-card" },
      { id: "twoPlayer", href: "/rules/two-player" },
      { id: "tips", href: "/tips" },
    ],
  },
  {
    id: "masterData",
    href: "/master-data/users",
    children: [
      { id: "masterDataUsers", href: "/master-data/users" },
      { id: "masterDataRoles", href: "/master-data/roles" },
      { id: "masterDataCorporations", href: "/master-data/corporations" },
    ],
  },
];

/** Flattened leaf-and-parent ids, handy for "select all" and counting. */
export function flattenMenu(nodes: MenuNode[] = MENU_TREE): MenuNode[] {
  return nodes.flatMap((node) => [node, ...flattenMenu(node.children ?? [])]);
}

export const ACTIONS = ["view", "create", "edit", "delete"] as const;
export type PermissionAction = (typeof ACTIONS)[number];

/** Per-menu action grants. A menu missing from the record is not visible. */
export type Permissions = Record<string, PermissionAction[]>;

/** Grant every action on every menu — used by the Super Admin fixture. */
function fullAccess(): Permissions {
  return Object.fromEntries(
    flattenMenu().map((node) => [node.id, [...ACTIONS]]),
  ) as Permissions;
}

/** Grant view-only on the listed menus. */
function viewOnly(ids: string[]): Permissions {
  return Object.fromEntries(ids.map((id) => [id, ["view" as const]]));
}

/* -------------------------------------------------------------------------- */
/* Corporations                                                               */
/* -------------------------------------------------------------------------- */

export type RecordStatus = "active" | "inactive";

export interface MasterCorporation {
  id: string;
  /** Display name of the company. */
  name: string;
  /** Short human-readable code, unique. Assumed format: 3–10 upper-case chars. */
  code: string;
  address: string;
  city: string;
  /** Person of contact. */
  picName: string;
  picPhone: string;
  picEmail: string;
  status: RecordStatus;
  /** Data-URI or remote path. The upload control is a simulation only. */
  logoUrl: string | null;
  notes: string;
  createdAt: string;
}

export const CORPORATIONS_SEED: MasterCorporation[] = [
  {
    id: "corp-weave",
    name: "Weave Textiles",
    code: "WEAVE",
    address: "Jl. Gatot Subroto Kav. 12, Blok B",
    city: "Jakarta Selatan",
    picName: "Ratna Wijaya",
    picPhone: "+62 812-1100-2201",
    picEmail: "ratna@weave.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 1 — fashion and textiles.",
    createdAt: "2025-02-11T03:20:00.000Z",
  },
  {
    id: "corp-etch",
    name: "Etch Media Group",
    code: "ETCH",
    address: "Jl. Asia Afrika No. 88, Lantai 4",
    city: "Bandung",
    picName: "Bagus Prakoso",
    picPhone: "+62 811-2233-9080",
    picEmail: "bagus@etch.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 1 — entertainment and broadcast.",
    createdAt: "2025-02-14T06:05:00.000Z",
  },
  {
    id: "corp-spark",
    name: "Spark Energy Nusantara",
    code: "SPARK",
    address: "Jl. Raya Darmo No. 210",
    city: "Surabaya",
    picName: "Dewi Anggraini",
    picPhone: "+62 813-5544-1122",
    picEmail: "dewi@sparkenergy.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 2 — power generation.",
    createdAt: "2025-03-02T01:45:00.000Z",
  },
  {
    id: "corp-fern",
    name: "Fern Agro Estate",
    code: "FERN",
    address: "Jl. Diponegoro No. 45",
    city: "Medan",
    picName: "Hendra Situmorang",
    picPhone: "+62 852-7788-3040",
    picEmail: "hendra@fernagro.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 2 — food and plantation.",
    createdAt: "2025-03-09T08:30:00.000Z",
  },
  {
    id: "corp-nest",
    name: "Nest Property",
    code: "NEST",
    address: "Jl. Pemuda No. 7, Ruko Sentra 3",
    city: "Semarang",
    picName: "Lestari Putri",
    picPhone: "+62 878-9012-3344",
    picEmail: "lestari@nestproperty.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 2 — real estate.",
    createdAt: "2025-03-21T04:10:00.000Z",
  },
  {
    id: "corp-bolt",
    name: "Bolt Telecom",
    code: "BOLT",
    address: "Jl. Sudirman No. 301, Menara Utara",
    city: "Jakarta Pusat",
    picName: "Yoga Pratama",
    picPhone: "+62 816-4455-6677",
    picEmail: "yoga@bolttelecom.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 3 — communications.",
    createdAt: "2025-04-04T02:00:00.000Z",
  },
  {
    id: "corp-roam",
    name: "Roam Travel Indonesia",
    code: "ROAM",
    address: "Jl. Legian No. 19",
    city: "Denpasar",
    picName: "Made Suardana",
    picPhone: "+62 819-3322-8899",
    picEmail: "made@roamtravel.co.id",
    status: "active",
    logoUrl: null,
    notes: "Tier 3 — travel and leisure.",
    createdAt: "2025-04-18T07:25:00.000Z",
  },
  {
    id: "corp-saxon",
    name: "Saxon City Holdings",
    code: "SAXON",
    address: "Jl. Merdeka Barat No. 1",
    city: "Jakarta Pusat",
    picName: "Ayu Kartika",
    picPhone: "+62 811-0001-0002",
    picEmail: "ayu@saxonholdings.co.id",
    status: "active",
    logoUrl: null,
    notes: "Holding company for the demo tables.",
    createdAt: "2025-01-06T09:00:00.000Z",
  },
  {
    id: "corp-rimba",
    name: "Rimba Logic",
    code: "RIMBA",
    address: "Jl. Cendrawasih No. 56",
    city: "Yogyakarta",
    picName: "Andi Dwiki",
    picPhone: "+62 856-1212-4545",
    picEmail: "andi@rumahlogic.com",
    status: "active",
    logoUrl: null,
    notes: "Internal team workspace.",
    createdAt: "2025-05-12T05:40:00.000Z",
  },
  {
    id: "corp-harbor",
    name: "Harbor Logistics",
    code: "HARBOR",
    address: "Jl. Pelabuhan Ratu No. 22, Gudang C",
    city: "Makassar",
    picName: "Fitri Ramadhani",
    picPhone: "+62 822-6677-1010",
    picEmail: "fitri@harborlog.co.id",
    status: "inactive",
    logoUrl: null,
    notes: "Contract ended — kept for historical records.",
    createdAt: "2024-11-28T10:15:00.000Z",
  },
  {
    id: "corp-lumen",
    name: "Lumen Digital",
    code: "LUMEN",
    address: "Jl. Hayam Wuruk No. 130",
    city: "Jakarta Barat",
    picName: "Rendra Saputra",
    picPhone: "+62 817-9988-2233",
    picEmail: "rendra@lumendigital.co.id",
    status: "inactive",
    logoUrl: null,
    notes: "Onboarding paused pending contract review.",
    createdAt: "2025-06-02T03:55:00.000Z",
  },
];

/* -------------------------------------------------------------------------- */
/* Roles                                                                      */
/* -------------------------------------------------------------------------- */

export interface MasterRole {
  id: string;
  name: string;
  description: string;
  permissions: Permissions;
  /** Built-in roles cannot be deleted; only their permissions are editable. */
  isSystem: boolean;
  createdAt: string;
}

export const ROLES_SEED: MasterRole[] = [
  {
    id: "role-super-admin",
    name: "Super Admin",
    description:
      "Akses penuh ke seluruh menu, termasuk manajemen master data dan pengaturan sistem.",
    permissions: fullAccess(),
    isSystem: true,
    createdAt: "2025-01-05T02:00:00.000Z",
  },
  {
    id: "role-admin",
    name: "Administrator",
    description:
      "Mengelola pengguna dan korporasi, tetapi tidak dapat mengubah konfigurasi role.",
    permissions: {
      home: ["view"],
      games: ["view", "create", "edit", "delete"],
      newGame: ["view", "create"],
      play: ["view"],
      gameTable: ["view", "edit"],
      merger: ["view", "edit"],
      end: ["view"],
      reference: ["view"],
      rules: ["view"],
      infoCard: ["view"],
      twoPlayer: ["view"],
      tips: ["view"],
      masterData: ["view"],
      masterDataUsers: ["view", "create", "edit", "delete"],
      masterDataCorporations: ["view", "create", "edit"],
    },
    isSystem: true,
    createdAt: "2025-01-05T02:05:00.000Z",
  },
  {
    id: "role-operator",
    name: "Operator Meja",
    description:
      "Menjalankan meja permainan: menempatkan petak, memproses merger, dan menutup permainan.",
    permissions: {
      home: ["view"],
      games: ["view", "create"],
      newGame: ["view", "create"],
      play: ["view"],
      gameTable: ["view", "create", "edit"],
      merger: ["view", "edit"],
      end: ["view", "edit"],
      reference: ["view"],
      rules: ["view"],
      infoCard: ["view"],
      tips: ["view"],
    },
    isSystem: false,
    createdAt: "2025-02-02T04:30:00.000Z",
  },
  {
    id: "role-corp-admin",
    name: "Admin Korporasi",
    description:
      "Mengelola pengguna di dalam satu korporasi saja, tanpa akses ke korporasi lain.",
    permissions: {
      home: ["view"],
      games: ["view"],
      play: ["view"],
      gameTable: ["view"],
      end: ["view"],
      reference: ["view"],
      rules: ["view"],
      infoCard: ["view"],
      masterData: ["view"],
      masterDataUsers: ["view", "create", "edit"],
    },
    isSystem: false,
    createdAt: "2025-02-19T06:15:00.000Z",
  },
  {
    id: "role-player",
    name: "Pemain",
    description: "Bermain di meja yang diikuti dan membaca seluruh materi aturan.",
    permissions: {
      home: ["view"],
      games: ["view"],
      newGame: ["view", "create"],
      play: ["view"],
      gameTable: ["view", "edit"],
      merger: ["view", "edit"],
      end: ["view"],
      reference: ["view"],
      rules: ["view"],
      infoCard: ["view"],
      twoPlayer: ["view"],
      tips: ["view"],
    },
    isSystem: true,
    createdAt: "2025-01-05T02:10:00.000Z",
  },
  {
    id: "role-auditor",
    name: "Auditor",
    description:
      "Hanya membaca. Dipakai untuk peninjauan hasil permainan dan riwayat transaksi saham.",
    permissions: viewOnly([
      "home",
      "games",
      "play",
      "gameTable",
      "end",
      "reference",
      "rules",
      "infoCard",
      "masterData",
      "masterDataUsers",
      "masterDataCorporations",
    ]),
    isSystem: false,
    createdAt: "2025-03-11T08:00:00.000Z",
  },
  {
    id: "role-trainer",
    name: "Pelatih",
    description:
      "Memandu pemain baru: akses penuh ke materi aturan dan dapat membuka meja latihan.",
    permissions: {
      home: ["view"],
      games: ["view", "create"],
      newGame: ["view", "create"],
      play: ["view"],
      gameTable: ["view", "edit"],
      reference: ["view", "create", "edit"],
      rules: ["view", "edit"],
      infoCard: ["view"],
      twoPlayer: ["view", "edit"],
      tips: ["view", "create", "edit"],
    },
    isSystem: false,
    createdAt: "2025-04-07T02:40:00.000Z",
  },
  {
    id: "role-observer",
    name: "Pengamat",
    description: "Menonton meja berjalan tanpa dapat melakukan aksi apa pun.",
    permissions: viewOnly(["home", "games", "play", "gameTable", "end"]),
    isSystem: false,
    createdAt: "2025-05-20T07:10:00.000Z",
  },
  {
    id: "role-support",
    name: "Support Desk",
    description:
      "Membantu pengguna yang bermasalah: dapat mereset kata sandi tanpa mengubah role.",
    permissions: {
      home: ["view"],
      games: ["view"],
      play: ["view"],
      gameTable: ["view"],
      reference: ["view"],
      rules: ["view"],
      infoCard: ["view"],
      tips: ["view"],
      masterData: ["view"],
      masterDataUsers: ["view", "edit"],
    },
    isSystem: false,
    createdAt: "2025-06-14T09:20:00.000Z",
  },
  {
    id: "role-guest",
    name: "Tamu",
    description: "Akses percobaan terbatas — hanya beranda dan materi aturan.",
    permissions: viewOnly(["home", "reference", "rules", "infoCard", "tips"]),
    isSystem: false,
    createdAt: "2025-07-01T01:30:00.000Z",
  },
];

/* -------------------------------------------------------------------------- */
/* Users                                                                      */
/* -------------------------------------------------------------------------- */

export interface MasterUser {
  id: string;
  fullName: string;
  email: string;
  username: string;
  roleId: string;
  /** Null when the account is not tied to a single corporation. */
  corporationId: string | null;
  status: RecordStatus;
  /** Null when the account has never signed in. */
  lastLoginAt: string | null;
  createdAt: string;
}

export const USERS_SEED: MasterUser[] = [
  {
    id: "user-liz",
    fullName: "Liz Hartono",
    email: "liz@saxon.city",
    username: "liz",
    roleId: "role-super-admin",
    corporationId: "corp-saxon",
    status: "active",
    lastLoginAt: "2026-08-08T01:12:00.000Z",
    createdAt: "2025-01-06T09:05:00.000Z",
  },
  {
    id: "user-charlie",
    fullName: "Charlie Nugroho",
    email: "charlie@saxon.city",
    username: "charlie",
    roleId: "role-admin",
    corporationId: "corp-saxon",
    status: "active",
    lastLoginAt: "2026-08-07T22:41:00.000Z",
    createdAt: "2025-01-06T09:06:00.000Z",
  },
  {
    id: "user-courtney",
    fullName: "Courtney Silalahi",
    email: "courtney@saxon.city",
    username: "courtney",
    roleId: "role-operator",
    corporationId: "corp-etch",
    status: "active",
    lastLoginAt: "2026-08-07T14:03:00.000Z",
    createdAt: "2025-01-06T09:07:00.000Z",
  },
  {
    id: "user-amanda",
    fullName: "Amanda Prasetyo",
    email: "amanda@saxon.city",
    username: "amanda",
    roleId: "role-player",
    corporationId: "corp-weave",
    status: "active",
    lastLoginAt: "2026-08-06T08:55:00.000Z",
    createdAt: "2025-01-06T09:08:00.000Z",
  },
  {
    id: "user-andi",
    fullName: "Andi Dwiki",
    email: "andi@rumahlogic.com",
    username: "andi",
    roleId: "role-super-admin",
    corporationId: "corp-rimba",
    status: "active",
    lastLoginAt: "2026-08-08T02:30:00.000Z",
    createdAt: "2025-05-12T05:45:00.000Z",
  },
  {
    id: "user-ratna",
    fullName: "Ratna Wijaya",
    email: "ratna@weave.co.id",
    username: "ratna.w",
    roleId: "role-corp-admin",
    corporationId: "corp-weave",
    status: "active",
    lastLoginAt: "2026-08-05T03:18:00.000Z",
    createdAt: "2025-02-11T03:25:00.000Z",
  },
  {
    id: "user-bagus",
    fullName: "Bagus Prakoso",
    email: "bagus@etch.co.id",
    username: "bagus.p",
    roleId: "role-corp-admin",
    corporationId: "corp-etch",
    status: "active",
    lastLoginAt: "2026-07-30T06:22:00.000Z",
    createdAt: "2025-02-14T06:10:00.000Z",
  },
  {
    id: "user-dewi",
    fullName: "Dewi Anggraini",
    email: "dewi@sparkenergy.co.id",
    username: "dewi.a",
    roleId: "role-auditor",
    corporationId: "corp-spark",
    status: "active",
    lastLoginAt: "2026-07-28T09:47:00.000Z",
    createdAt: "2025-03-02T01:50:00.000Z",
  },
  {
    id: "user-hendra",
    fullName: "Hendra Situmorang",
    email: "hendra@fernagro.co.id",
    username: "hendra.s",
    roleId: "role-trainer",
    corporationId: "corp-fern",
    status: "active",
    lastLoginAt: "2026-08-04T11:09:00.000Z",
    createdAt: "2025-03-09T08:35:00.000Z",
  },
  {
    id: "user-lestari",
    fullName: "Lestari Putri",
    email: "lestari@nestproperty.co.id",
    username: "lestari.p",
    roleId: "role-player",
    corporationId: "corp-nest",
    status: "inactive",
    lastLoginAt: "2026-05-19T04:31:00.000Z",
    createdAt: "2025-03-21T04:15:00.000Z",
  },
  {
    id: "user-yoga",
    fullName: "Yoga Pratama",
    email: "yoga@bolttelecom.co.id",
    username: "yoga.p",
    roleId: "role-support",
    corporationId: "corp-bolt",
    status: "active",
    lastLoginAt: "2026-08-07T07:14:00.000Z",
    createdAt: "2025-04-04T02:05:00.000Z",
  },
  {
    id: "user-made",
    fullName: "Made Suardana",
    email: "made@roamtravel.co.id",
    username: "made.s",
    roleId: "role-observer",
    corporationId: "corp-roam",
    status: "active",
    lastLoginAt: null,
    createdAt: "2025-04-18T07:30:00.000Z",
  },
  {
    id: "user-fitri",
    fullName: "Fitri Ramadhani",
    email: "fitri@harborlog.co.id",
    username: "fitri.r",
    roleId: "role-guest",
    corporationId: "corp-harbor",
    status: "inactive",
    lastLoginAt: "2025-12-02T02:44:00.000Z",
    createdAt: "2024-11-28T10:20:00.000Z",
  },
  {
    id: "user-rendra",
    fullName: "Rendra Saputra",
    email: "rendra@lumendigital.co.id",
    username: "rendra.s",
    roleId: "role-player",
    corporationId: "corp-lumen",
    status: "inactive",
    lastLoginAt: null,
    createdAt: "2025-06-02T04:00:00.000Z",
  },
  {
    id: "user-ayu",
    fullName: "Ayu Kartika",
    email: "ayu@saxonholdings.co.id",
    username: "ayu.k",
    roleId: "role-admin",
    corporationId: "corp-saxon",
    status: "active",
    lastLoginAt: "2026-08-08T00:05:00.000Z",
    createdAt: "2025-01-06T09:10:00.000Z",
  },
  {
    id: "user-tirta",
    fullName: "Tirta Wibowo",
    email: "tirta.w@rumahlogic.com",
    username: "tirta.w",
    roleId: "role-operator",
    corporationId: null,
    status: "active",
    lastLoginAt: "2026-08-03T05:52:00.000Z",
    createdAt: "2025-07-15T03:12:00.000Z",
  },
];

/* -------------------------------------------------------------------------- */
/* Derived helpers                                                            */
/* -------------------------------------------------------------------------- */

export function countUsersByRole(users: MasterUser[], roleId: string) {
  return users.filter((user) => user.roleId === roleId).length;
}

export function countActiveUsersByRole(users: MasterUser[], roleId: string) {
  return users.filter((user) => user.roleId === roleId && user.status === "active")
    .length;
}

export function countUsersByCorporation(users: MasterUser[], corporationId: string) {
  return users.filter((user) => user.corporationId === corporationId).length;
}

/** Total number of granted actions across every menu — shown on the role list. */
export function countGrantedActions(permissions: Permissions) {
  return Object.values(permissions).reduce((sum, actions) => sum + actions.length, 0);
}

/** A menu node pruned to what a role may see. */
export interface VisibleMenu extends MenuNode {
  children: VisibleMenu[];
}

/** Menus the role can see, in MENU_TREE order, pruned to visible branches. */
export function visibleMenus(
  permissions: Permissions,
  nodes: MenuNode[] = MENU_TREE,
): VisibleMenu[] {
  return nodes
    .map((node): VisibleMenu | null => {
      const children = visibleMenus(permissions, node.children ?? []);
      const canView = permissions[node.id]?.includes("view") ?? false;
      // A parent stays in the preview when any of its children survive, even
      // if the parent itself was not ticked — otherwise the child would be
      // reachable with nothing to hang it under.
      return canView || children.length > 0 ? { ...node, children } : null;
    })
    .filter((node): node is VisibleMenu => node !== null);
}

/** A short random-looking password for the "generate" option in the user form. */
export function generatePassword(length = 14) {
  // Ambiguous glyphs (0/O, 1/l/I) are left out so the value can be read aloud.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}
