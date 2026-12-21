import { useSyncExternalStore } from "react";

interface Draft {
    content: string;
    revision: number;
    publishing: boolean;
    failure: {sessionId?: string, error: unknown} | null;
}

// The editor can unmount while its request is still running.
const drafts = new Map<string, Draft>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void){
    listeners.add(listener);
    return ()=>{ listeners.delete(listener); };
}

function readDraft(key: string){
    const existing = drafts.get(key);
    if(existing) return existing;

    let content = "";
    try{
        content = sessionStorage.getItem(key) ?? "";
    }catch{
        // Storage is unavailable. Keep the draft in memory for this tab.
    }

    const draft = {content, revision: 0, publishing: false, failure: null};
    drafts.set(key, draft);
    return draft;
}

function updateDraft(key: string, draft: Draft){
    drafts.set(key, draft);
    try{
        if(draft.content) sessionStorage.setItem(key, draft.content);
        else sessionStorage.removeItem(key);
    }catch{
        // The in-memory copy still works across route changes.
    }
    listeners.forEach(listener=> listener());
}

export function useDraft(userId: string, sessionId?: string){
    const key = `write-draft-${userId}`;
    const draft = useSyncExternalStore(subscribe, ()=> readDraft(key));

    function edit(content: string, keepError: boolean){
        const current = readDraft(key);
        updateDraft(key, {
            ...current, content, revision: current.revision + 1,
            failure: keepError ? current.failure : null
        });
    }

    function beginPublish(){
        // Check synchronously, including two submits before React renders.
        if(readDraft(key) !== draft || draft.publishing) return false;
        updateDraft(key, {...draft, publishing: true, failure: null});
        return true;
    }

    function finishPublish(result: {ok: true} | {ok: false, error: unknown, authFailure: boolean}){
        const current = readDraft(key);
        // Retyping the same text still counts as a new revision.
        const unchanged = current.revision === draft.revision;
        updateDraft(key, {
            ...current, publishing: false,
            content: result.ok && unchanged ? "" : current.content,
            failure: result.ok || (!unchanged && !result.authFailure) ? null : {sessionId, error: result.error}
        });
        return unchanged;
    }

    const error = draft.failure && draft.failure.sessionId === sessionId ? draft.failure.error : null;
    return {content: draft.content, publishing: draft.publishing, error, edit, beginPublish, finishPublish};
}