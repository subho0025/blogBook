import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ProfileSessionContext } from "./hooks/useProfiles";
import { authClient } from "./lib/auth-client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthPage } from "./pages/AuthPage";
import { FeedPage } from "./pages/FeedPage";
import { WritePage } from "./pages/WritePage";
import { AppLayout } from "./components/AppLayout";
import { PostPage } from "./pages/PostPage";
import { ProfileGate } from "./components/ProfileGate";
import { ProfilePage } from "./pages/ProfilePage";

function AppRoutes(){

    const {data: session, isPending, error, refetch} = authClient.useSession();
    // A failed refetch can leave the signed-out session in Better Auth's cache.
    const [signedOutId, setSignedOutId] = useState<string>();
    const user = session && session.session.id !== signedOutId ? session.user : undefined;
    const client = useQueryClient();
    const recovery = useRef<Promise<void> | null>(null);
    const [sessionNotice, setSessionNotice] = useState(false);

    const refreshSession = useCallback(()=>{
        if(!recovery.current){
            setSessionNotice(true);
            recovery.current = refetch().finally(()=>{ recovery.current = null; });
        }
        return recovery.current;
    }, [refetch]);

    useEffect(()=>{
        // Keep public posts and lists when accounts change.
        client.removeQueries({
            queryKey: ["profiles", "me"],
            predicate: query=>query.queryKey[2] !== user?.id
        });
    }, [client, user?.id]);

    const location = useLocation();
    const [sessionChecked, setSessionChecked] = useState(false);

    const failed = error && error.status !== 401;
    if(!sessionChecked && !isPending && !failed) setSessionChecked(true);

    const status = isPending ? <p role="status">Checking session...</p>
                              : failed ? <button type="button" onClick={()=> void refetch()}>Retry session check</button>
                                       : null;

    function authPage(signup: boolean){
        if(user){
            const {postId, choice, fromComments} = location.state ?? {};

            if(typeof postId === "string" && fromComments === true){
                return <Navigate to={`/posts/${encodeURIComponent(postId)}#comments`} replace />;
            }

            if(typeof postId === "string" &&
                (choice === "like" || choice === "dislike")){
                return <Navigate to={`/posts/${encodeURIComponent(postId)}`}
                    replace state={{postId, choice, viewerId: user.id}}
                />;
            }

            const destination = location.state?.fromWrite === true ? "/write" : "/";
            return <Navigate to={destination} replace />;
        }

        if(!sessionChecked) return status;

        return (
            <>
                {failed && <div role="alert" className="text-center text-sm">{status}</div>}
                <AuthPage key={signup ? "signup" : "login"} signup={signup}/>
            </>
        );
    }

    return (
        <ProfileSessionContext.Provider value={refreshSession}>
            {sessionNotice && (
                <div role="status" className="flex flex-wrap items-center justify-center gap-3 bg-muted px-4 py-2 text-sm">
                    {failed ? "Couldn't verify your session." : "Your session may have changed. Check your account before continuing."}
                    {failed && <button type="button" className="underline" onClick={()=>void refreshSession()}>Retry</button>}
                    <button type="button" className="underline" onClick={()=>setSessionNotice(false)}>Dismiss</button>
                </div>
            )}
            <Routes>
                <Route path="/signup" element={authPage(true)} />
                <Route path="/login" element={authPage(false)} />

                <Route element={<AppLayout user={user} status={user ? null : status}
                    onLogout={()=> setSignedOutId(session?.session.id)} />}>
                    <Route element={<ProfileGate key={user?.id ?? "guest"} userId={user?.id} />}>
                        <Route index element={status ?? <FeedPage viewerId={user?.id ?? null} />}/>
                        <Route path="/write" element={
                            user ? <WritePage key={user.id} userId={user.id} />
                                : status ? null
                                        : <Navigate to="/login" state={{fromWrite: true}} replace />
                        }/>
                    </Route>
                    <Route path="/posts/:id" element={
                        status ?? <PostPage
                            key={user?.id ?? "guest"}
                            viewerId={error ? null : (user?.id ?? null)}
                        />
                    }/>
                    <Route path="/u/:username" element={status ?? <ProfilePage key={user?.id ?? "guest"} viewerId={user?.id ?? null} />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </ProfileSessionContext.Provider>
    );
}

function App(){
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    );
}

export default App;