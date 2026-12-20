import { authClient } from "./lib/auth-client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthPage } from "./pages/AuthPage";
import { FeedPage } from "./pages/FeedPage";
import { WritePage } from "./pages/WritePage";
import { AppLayout } from "./components/AppLayout";

function App() {

  const {data: session, isPending, error, refetch} = authClient.useSession();

  const status = isPending ? <p>Checking Session...</p>
                           : error ? <button onClick={()=> refetch()}>Retry</button>
                                   : null;

  return (
    <main className="min-h-dvh">

      <BrowserRouter>
        <Routes>
          <Route path="/signup" element={ status ?? (session?.user ? <Navigate to="/" replace />
                                                                   :<AuthPage key="signup" signup={true} />)
                                        } />
          <Route path="/login" element={ status ?? (session?.user ? <Navigate to="/" replace />
                                                                  :<AuthPage key="login" signup={false} />)
                                       } />

          <Route element={<AppLayout user={session?.user} status={status} />}>

              <Route path="/" element={<FeedPage key="feed"/>}/>

              <Route path="/write" element={status ?? (session?.user ? <WritePage key="write"/> 
                                                                    : <Navigate to="/login" replace />)
                                            } />
                                            
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

      
      </BrowserRouter>
    </main>
  );
}

export default App;