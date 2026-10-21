import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createSession,
  deleteAccount,
  getMessage,
  listMessages,
  login,
  markSeen,
  MailError,
  type FullMessage,
  type MessageSummary,
  type Session,
} from "@/lib/mailtm";


const KEY = "tempinbox.session";
export const POLL_MS = 10000;

export function useTempInbox() {
  const [session, setSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [creating, setCreating] = useState(false);
  const [messages, setMessages] = useState<MessageSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [full, setFull] = useState<Record<string, FullMessage>>({});
  const [msgLoading, setMsgLoading] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);

  const inflight = useRef(false);
  const sessionRef = useRef<Session | null>(null);
  const known = useRef<Set<string>>(new Set());
  sessionRef.current = session;

  const persist = (s: Session | null) => {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  };

  const refresh = useCallback(
    async (silent = false) => {
      const s = sessionRef.current;
      if (!s || inflight.current) return;
      inflight.current = true;
      if (!silent) setRefreshing(true);
      try {
        let list: MessageSummary[];
        try {
          list = await listMessages(s.token);
        } catch (e) {
          if (e instanceof MailError && e.status === 401) {
            const t = await login(s.address, s.password);
            const ns = { ...s, token: t.token };
            sessionRef.current = ns;
            setSession(ns);
            persist(ns);
            list = await listMessages(ns.token);
          } else throw e;
        }
        if (sessionRef.current?.id !== s.id) return;
        const fresh = list.filter((m) => !known.current.has(m.id));
        if (known.current.size > 0 || loaded) {
          if (fresh.length)
            toast.success(
              fresh.length === 1
                ? `New email from ${fresh[0]!.from.name || fresh[0]!.from.address}`
                : `${fresh.length} new emails`,
            );
        }
        list.forEach((m) => known.current.add(m.id));
        setMessages(list);
        setLoaded(true);
        setInboxError(null);
      } catch (e) {
        setInboxError((e as Error).message);
        if (!silent) toast.error((e as Error).message);
      } finally {
        inflight.current = false;
        setRefreshing(false);
      }
    },
    [loaded],
  );


  useEffect(() => {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      try {
        setSession(JSON.parse(raw));
      } catch {
        persist(null);
      }
    }
    setRestoring(false);
  }, []);

  useEffect(() => {
    if (session && !loaded) refresh();
  }, [session, loaded, refresh]);

  useEffect(() => {
    if (!session || !autoRefresh) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh(true);
    }, POLL_MS);
    const onVis = () => {
      if (document.visibilityState === "visible") refresh(true);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [session?.id, autoRefresh, refresh]);


  const generate = useCallback(
    async (custom?: { username: string; domain: string }): Promise<string | null> => {
      if (creating) return "busy";
      setCreating(true);
      try {
        const s = await createSession(custom);
        known.current = new Set();
        setMessages([]);
        setFull({});
        setSelectedId(null);
        setLoaded(false);
        setInboxError(null);
        sessionRef.current = s;
        setSession(s);
        persist(s);
        toast.success("Your new address is ready");
        return null;
      } catch (e) {
        const msg = (e as Error).message || "Couldn't create an address. Try again.";
        toast.error(msg);
        return msg;
      } finally {
        setCreating(false);
      }
    },
    [creating],
  );


  const deactivate = useCallback(async (): Promise<string | null> => {
    const s = sessionRef.current;
    if (!s) return null;
    try {
      await deleteAccount(s.token, s.id);
      sessionRef.current = null;
      setSession(null);
      persist(null);
      setMessages([]);
      setFull({});
      setSelectedId(null);
      setLoaded(false);
      setInboxError(null);
      known.current.clear();
      toast.success("Temporary address deactivated");
      return null;
    } catch (e) {
      const msg = (e as Error).message || "Couldn't deactivate this address. Try again.";
      toast.error(msg);
      return msg;
    }
  }, []);

  const open = useCallback(
    async (id: string) => {
      const s = sessionRef.current;
      if (!s) return;
      setSelectedId(id);
      setMsgError(null);
      setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, seen: true } : m)));
      if (full[id]) return;
      setMsgLoading(true);
      try {
        const m = await getMessage(s.token, id);
        setFull((f) => ({ ...f, [id]: m }));
        markSeen(s.token, id);
      } catch (e) {
        setMsgError((e as Error).message);
      } finally {
        setMsgLoading(false);
      }
    },
    [full],
  );

  const copy = useCallback(async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.address);
      toast.success("Address copied");
    } catch {
      toast.error("Couldn't copy — select the address and copy it manually.");
    }
  }, [session]);

  return {
    session,
    restoring,
    creating,
    messages,
    loaded,
    refreshing,
    inboxError,
    autoRefresh,
    setAutoRefresh,
    selectedId,
    selected: selectedId ? full[selectedId] : undefined,
    selectedSummary: messages.find((m) => m.id === selectedId),
    msgLoading,
    msgError,
    generate,
    deactivate,
    refresh: () => refresh(false),
    open,
    close: () => setSelectedId(null),
    copy,
  };
}
