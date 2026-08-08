/**
 * Form schemas for the Master Data screens.
 *
 * These drive React Hook Form through `zodResolver` only — there is no server
 * counterpart yet, because these screens are still UI-only. Every `message` is
 * an i18n key so the forms can render errors in the active locale; keep them in
 * sync with `masterData.errors.*` in messages/id.json and messages/en.json.
 */
import { z } from "zod";

import { ACTIONS } from "@/lib/master-data";

const E = "masterData.errors";

const statusSchema = z.enum(["active", "inactive"]);

/* -------------------------------------------------------------------------- */
/* User                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * How the new account gets its first password.
 *  - `generate`   — the system makes one and shows it once.
 *  - `manual`     — the administrator types it here.
 *  - `firstLogin` — no password is set; the user chooses one on first sign-in.
 */
export const PASSWORD_MODES = ["generate", "manual", "firstLogin"] as const;
export type PasswordMode = (typeof PASSWORD_MODES)[number];

export const userFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { message: `${E}.fullNameRequired` })
      .max(60, { message: `${E}.fullNameTooLong` }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, { message: `${E}.emailRequired` })
      .email({ message: `${E}.emailInvalid` }),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, { message: `${E}.usernameRequired` })
      .max(24, { message: `${E}.usernameTooLong` })
      .regex(/^[a-z0-9._-]+$/, { message: `${E}.usernameFormat` }),
    roleId: z.string().min(1, { message: `${E}.roleRequired` }),
    /** Empty string means "not tied to a corporation". */
    corporationId: z.string(),
    status: statusSchema,
    /** Only meaningful while creating; ignored on edit. */
    passwordMode: z.enum(PASSWORD_MODES),
    password: z.string(),
    /** Set by the form, not the user — switches off the password rules. */
    isEdit: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.isEdit || values.passwordMode !== "manual") return;
    // Only a hand-typed password is validated here; the other two modes never
    // produce a value the administrator has to get right.
    if (values.password.length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: `${E}.passwordTooShort`,
      });
    } else if (values.password.length > 72) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: `${E}.passwordTooLong`,
      });
    }
  });

export type UserFormValues = z.infer<typeof userFormSchema>;

/* -------------------------------------------------------------------------- */
/* Role                                                                       */
/* -------------------------------------------------------------------------- */

export const roleFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: `${E}.roleNameRequired` })
    .max(40, { message: `${E}.roleNameTooLong` }),
  description: z
    .string()
    .trim()
    .max(200, { message: `${E}.descriptionTooLong` }),
  permissions: z.record(z.string(), z.array(z.enum(ACTIONS))),
});

export type RoleFormValues = z.infer<typeof roleFormSchema>;

/* -------------------------------------------------------------------------- */
/* Corporation                                                                */
/* -------------------------------------------------------------------------- */

export const corporationFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: `${E}.corpNameRequired` })
    .max(60, { message: `${E}.corpNameTooLong` }),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, { message: `${E}.codeRequired` })
    .max(10, { message: `${E}.codeTooLong` })
    .regex(/^[A-Z0-9-]+$/, { message: `${E}.codeFormat` }),
  address: z
    .string()
    .trim()
    .min(5, { message: `${E}.addressRequired` })
    .max(160, { message: `${E}.addressTooLong` }),
  city: z
    .string()
    .trim()
    .min(2, { message: `${E}.cityRequired` })
    .max(40, { message: `${E}.cityTooLong` }),
  picName: z
    .string()
    .trim()
    .min(2, { message: `${E}.picNameRequired` })
    .max(60, { message: `${E}.picNameTooLong` }),
  picPhone: z
    .string()
    .trim()
    .min(7, { message: `${E}.picPhoneRequired` })
    .max(24, { message: `${E}.picPhoneTooLong` })
    .regex(/^[+()\d][\d\s()+-]*$/, { message: `${E}.picPhoneFormat` }),
  picEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, { message: `${E}.picEmailRequired` })
    .email({ message: `${E}.picEmailInvalid` }),
  status: statusSchema,
  notes: z.string().trim().max(240, { message: `${E}.notesTooLong` }),
  /** Data URI produced by the simulated upload control. */
  logoUrl: z.string().nullable(),
});

export type CorporationFormValues = z.infer<typeof corporationFormSchema>;
