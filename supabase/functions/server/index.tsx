import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

app.use("*", logger(console.log));
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

/* ── Auth helper ─────────────────────────────────────────────────── */
async function getUserId(authHeader: string | undefined): Promise<string | null> {
  try {
    const token = authHeader?.split(" ")[1];
    if (!token) return null;
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return null;
    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return null;
    return user.id;
  } catch (e) {
    console.log("getUserId error:", e);
    return null;
  }
}

/* ── KV key helpers ──────────────────────────────────────────────── */
const txKey     = (uid: string) => `user:${uid}:transactions`;
const budgetKey = (uid: string) => `user:${uid}:budgets`;
const goalKey   = (uid: string) => `user:${uid}:goals`;
const prefKey   = (uid: string) => `user:${uid}:preferences`;

/* ── Health ──────────────────────────────────────────────────────── */
app.get("/make-server-6fbd7e3b/health", (c) => c.json({ status: "ok" }));

/* ══════════════════════════════════════════════════════════════════
   AUTH — Sign Up
══════════════════════════════════════════════════════════════════ */
app.post("/make-server-6fbd7e3b/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseKey) {
      return c.json({ error: "Server configuration error" }, 500);
    }
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name: name || "User" },
      email_confirm: true,
    });
    if (error) return c.json({ error: error.message }, 400);
    return c.json({ data, message: "User created successfully" });
  } catch (err: any) {
    console.log("Signup error:", err);
    return c.json({ error: err.message || "Unknown error" }, 500);
  }
});

/* ══════════════════════════════════════════════════════════════════
   TRANSACTIONS
══════════════════════════════════════════════════════════════════ */

/** GET /transactions — return all transactions for the user */
app.get("/make-server-6fbd7e3b/transactions", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const data = await kv.get(txKey(userId));
    return c.json({ transactions: data ?? [] });
  } catch (err: any) {
    console.log("GET /transactions error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** POST /transactions — add a single transaction */
app.post("/make-server-6fbd7e3b/transactions", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const tx = await c.req.json();
    const existing: any[] = (await kv.get(txKey(userId))) ?? [];
    // Replace if ID exists (idempotent), otherwise prepend
    const idx = existing.findIndex((t: any) => t.id === tx.id);
    const updated = idx >= 0
      ? existing.map((t: any) => (t.id === tx.id ? tx : t))
      : [tx, ...existing];
    // Keep sorted by date desc
    updated.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    await kv.set(txKey(userId), updated);
    return c.json({ transaction: tx });
  } catch (err: any) {
    console.log("POST /transactions error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** PUT /transactions/:id — update a transaction */
app.put("/make-server-6fbd7e3b/transactions/:id", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing: any[] = (await kv.get(txKey(userId))) ?? [];
    const updated = existing
      .map((t: any) => (t.id === id ? { ...updates, id } : t))
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    await kv.set(txKey(userId), updated);
    return c.json({ success: true });
  } catch (err: any) {
    console.log("PUT /transactions/:id error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** DELETE /transactions/:id — remove a transaction */
app.delete("/make-server-6fbd7e3b/transactions/:id", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const existing: any[] = (await kv.get(txKey(userId))) ?? [];
    await kv.set(txKey(userId), existing.filter((t: any) => t.id !== id));
    return c.json({ success: true });
  } catch (err: any) {
    console.log("DELETE /transactions/:id error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** POST /transactions/restore — put a deleted transaction back */
app.post("/make-server-6fbd7e3b/transactions/restore", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const tx = await c.req.json();
    const existing: any[] = (await kv.get(txKey(userId))) ?? [];
    if (existing.find((t: any) => t.id === tx.id)) {
      return c.json({ success: true }); // already there
    }
    const updated = [...existing, tx].sort(
      (a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    await kv.set(txKey(userId), updated);
    return c.json({ success: true });
  } catch (err: any) {
    console.log("POST /transactions/restore error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/* ══════════════════════════════════════════════════════════════════
   BUDGETS
══════════════════════════════════════════════════════════════════ */

/** GET /budgets */
app.get("/make-server-6fbd7e3b/budgets", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const data = await kv.get(budgetKey(userId));
    return c.json({ budgets: data ?? null }); // null means "use defaults"
  } catch (err: any) {
    console.log("GET /budgets error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** PUT /budgets — save entire budgets array */
app.put("/make-server-6fbd7e3b/budgets", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const { budgets } = await c.req.json();
    await kv.set(budgetKey(userId), budgets);
    return c.json({ success: true });
  } catch (err: any) {
    console.log("PUT /budgets error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/* ══════════════════════════════════════════════════════════════════
   GOALS
══════════════════════════════════════════════════════════════════ */

/** GET /goals */
app.get("/make-server-6fbd7e3b/goals", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const data = await kv.get(goalKey(userId));
    return c.json({ goals: data ?? [] });
  } catch (err: any) {
    console.log("GET /goals error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** PUT /goals — save entire goals array */
app.put("/make-server-6fbd7e3b/goals", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const { goals } = await c.req.json();
    await kv.set(goalKey(userId), goals);
    return c.json({ success: true });
  } catch (err: any) {
    console.log("PUT /goals error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/* ══════════════════════════════════════════════════════════════════
   PREFERENCES (currency, etc.)
══════════════════════════════════════════════════════════════════ */

/** GET /preferences */
app.get("/make-server-6fbd7e3b/preferences", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const data = await kv.get(prefKey(userId));
    return c.json(data ?? {});
  } catch (err: any) {
    console.log("GET /preferences error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/** PUT /preferences */
app.put("/make-server-6fbd7e3b/preferences", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const body = await c.req.json();
    const existing: any = (await kv.get(prefKey(userId))) ?? {};
    await kv.set(prefKey(userId), { ...existing, ...body });
    return c.json({ success: true });
  } catch (err: any) {
    console.log("PUT /preferences error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/* ══════════════════════════════════════════════════════════════════
   ACCOUNT MANAGEMENT
══════════════════════════════════════════════════════════════════ */

/** DELETE /delete-account — permanently delete user account + all KV data */
app.delete("/make-server-6fbd7e3b/delete-account", async (c) => {
  try {
    const userId = await getUserId(c.req.header("Authorization"));
    if (!userId) return c.json({ error: "Unauthorized" }, 401);

    const supabaseUrl  = Deno.env.get("SUPABASE_URL")!;
    const serviceKey   = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    // Wipe all user KV data first
    await Promise.allSettled([
      kv.del(txKey(userId)),
      kv.del(budgetKey(userId)),
      kv.del(goalKey(userId)),
      kv.del(prefKey(userId)),
    ]);

    // Delete the Supabase auth account
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.log("DELETE /delete-account auth error:", error);
      return c.json({ error: `Account deletion failed: ${error.message}` }, 500);
    }

    return c.json({ success: true });
  } catch (err: any) {
    console.log("DELETE /delete-account error:", err);
    return c.json({ error: err.message ?? "Unknown error" }, 500);
  }
});

Deno.serve(app.fetch);
