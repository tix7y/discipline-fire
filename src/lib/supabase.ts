import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { toDateKey } from "./dates";
import type {
  DuelBundle,
  SupabaseDuelRow,
  SupabaseUserRow,
  TelegramUser,
  TrackerState,
} from "./types";

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (clientInstance) return clientInstance;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  clientInstance = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return clientInstance;
}

export async function syncUserToSupabase(
  user: TelegramUser,
  state: TrackerState
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const todayKey = toDateKey(new Date());
  const completedIds = state.completions[todayKey] ?? [];
  const completedTitles = state.habits
    .filter((h) => completedIds.includes(h.id))
    .map((h) => `${h.emoji} ${h.title}`);

  const payload: SupabaseUserRow = {
    telegram_id: user.id,
    first_name: user.firstName,
    last_name: user.lastName ?? null,
    username: user.username ?? null,
    photo_url: user.photoUrl ?? null,
    streak: state.streak,
    freezes: state.freezes,
    today_completed: completedTitles.length,
    today_total: state.habits.length,
    today_date: todayKey,
    completed_habits_today: completedTitles,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("users")
    .upsert(payload, { onConflict: "telegram_id" });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function createDuelInSupabase(
  duelId: string,
  challengerId: number
): Promise<{ duel: SupabaseDuelRow | null; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { duel: null, error: "Supabase not configured" };

  const { data, error } = await supabase
    .from("duels")
    .upsert(
      {
        id: duelId,
        challenger_id: challengerId,
        duration_days: 7,
        status: "pending",
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    return { duel: null, error: error.message };
  }

  return { duel: data as SupabaseDuelRow };
}

export async function joinDuelByStartParam(
  startParam: string,
  currentUserId: number
): Promise<{
  duel: SupabaseDuelRow | null;
  joined: boolean;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { duel: null, joined: false, error: "Supabase not configured" };

  const duelId = startParam.startsWith("duel_")
    ? startParam
    : `duel_${startParam}`;

  const { data: existing, error: fetchError } = await supabase
    .from("duels")
    .select("*")
    .eq("id", duelId)
    .maybeSingle();

  if (fetchError) {
    return { duel: null, joined: false, error: fetchError.message };
  }

  if (!existing) {
    return { duel: null, joined: false, error: "Дуэль не найдена" };
  }

  const duel = existing as SupabaseDuelRow;

  if (
    duel.challenger_id !== currentUserId &&
    (duel.opponent_id === null || duel.opponent_id === currentUserId)
  ) {
    const { data: updated, error: updateError } = await supabase
      .from("duels")
      .update({
        opponent_id: currentUserId,
        status: "active",
        started_at: duel.started_at ?? new Date().toISOString(),
      })
      .eq("id", duelId)
      .select("*")
      .single();

    if (updateError) {
      return { duel, joined: false, error: updateError.message };
    }

    return {
      duel: updated as SupabaseDuelRow,
      joined: duel.opponent_id === null,
    };
  }

  return { duel, joined: false };
}

export async function findLatestDuelForUser(
  userId: number
): Promise<SupabaseDuelRow | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("duels")
    .select("*")
    .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return data as SupabaseDuelRow;
}

export async function fetchDuelBundle(
  duelId: string
): Promise<{ bundle: DuelBundle | null; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { bundle: null, error: "Supabase not configured" };

  const { data: duelData, error: duelError } = await supabase
    .from("duels")
    .select("*")
    .eq("id", duelId)
    .maybeSingle();

  if (duelError) {
    return { bundle: null, error: duelError.message };
  }
  if (!duelData) {
    return { bundle: null };
  }

  const duel = duelData as SupabaseDuelRow;
  const userIds = [duel.challenger_id];
  if (duel.opponent_id !== null) {
    userIds.push(duel.opponent_id);
  }

  const { data: usersData, error: usersError } = await supabase
    .from("users")
    .select("*")
    .in("telegram_id", userIds);

  if (usersError) {
    return {
      bundle: { duel, challenger: null, opponent: null },
      error: usersError.message,
    };
  }

  const users = (usersData ?? []) as SupabaseUserRow[];
  const challenger =
    users.find((u) => u.telegram_id === duel.challenger_id) ?? null;
  const opponent =
    duel.opponent_id !== null
      ? (users.find((u) => u.telegram_id === duel.opponent_id) ?? null)
      : null;

  return {
    bundle: { duel, challenger, opponent },
  };
}

export function subscribeToDuelRealtime(
  duelId: string,
  challengerId: number,
  opponentId: number | null,
  onChange: () => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`duel-live-${duelId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "duels",
        filter: `id=eq.${duelId}`,
      },
      () => onChange()
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "users",
        filter: `telegram_id=eq.${challengerId}`,
      },
      () => onChange()
    );

  if (opponentId !== null) {
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "users",
        filter: `telegram_id=eq.${opponentId}`,
      },
      () => onChange()
    );
  }

  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
