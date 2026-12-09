import { z } from "zod";
import { reasonSchema } from "../admin/http";
import { SETTING_KEYS } from "./service";

export const changeSchema = reasonSchema.extend({
  key: z.enum(SETTING_KEYS),
  value: z.string().trim().min(1).max(40),
  // ISO 8601 dengan zona waktu; kosong berarti sekarang.
  effectiveFrom: z.iso.datetime({ offset: true }).optional(),
});
