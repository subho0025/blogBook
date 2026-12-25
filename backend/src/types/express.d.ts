import type { auth } from "../lib/auth.js";
import type { profiles } from "../db/schema/profiles.js";

declare global {
    namespace Express {
        interface Locals {
            user?: typeof auth.$Infer.Session.user;
            profile?: Pick<
                typeof profiles.$inferSelect,
                "userId" | "username"
            >;
        }
    }
}