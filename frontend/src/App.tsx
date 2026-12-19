import { AuthPage } from "./pages/AuthPage";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

function App() {

  return (
    <main className="max-w-xl mx-auto p-6 space-y-6">

      <BrowserRouter>
        <Routes>
          <Route path="/signup" element={<AuthPage key="signup" signup={true} />} />
          <Route path="/login" element={<AuthPage key="login" signup={false} />} />
          <Route path="/" element={<Navigate to="/login" replace/>}/>
        </Routes>

      
      </BrowserRouter>
    </main>
  );
}

export default App;