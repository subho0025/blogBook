import { useState } from "react";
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
    const location = useLocation();
    const [sessionChecked, setSessionChecked] = useState(false);

    const failed = error && error.status !== 401;
    if(!sessionChecked && !isPending && !failed) setSessionChecked(true);

    const status = isPending ? <p role="status">Checking session...</p>
                              : failed ? <button type="button" onClick={()=> void refetch()}>Retry session check</button>
                                       : null;

    function authPage(signup: boolean){
        if(user){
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
        <Routes>
            <Route path="/signup" element={authPage(true)} />
            <Route path="/login" element={authPage(false)} />

            <Route element={<AppLayout user={user} status={user ? null : status}
                onLogout={()=> setSignedOutId(session?.session.id)} />}>
                <Route element={<ProfileGate key={user?.id} userId={user?.id} />}>
                    <Route index element={<FeedPage />} />
                    <Route path="/write" element={
                        user ? <WritePage key={user.id} userId={user.id} />
                            : status ? null
                                    : <Navigate to="/login" state={{fromWrite: true}} replace />
                    }/>
                </Route>
                <Route path="/posts/:id" element={<PostPage />} />
                <Route path="/u/:username" element={status ?? <ProfilePage key={user?.id ?? "guest"} viewerId={user?.id ?? null} />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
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