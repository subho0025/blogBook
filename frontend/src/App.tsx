import { AuthPage } from "./pages/AuthPage";
import { BrowserRouter, Route, Routes } from "react-router-dom";

function App() {

  return (
    <main className="max-w-xl mx-auto p-6 space-y-6">

      <BrowserRouter>
        <Routes>
          <Route path="/signup" element={<AuthPage signup={true} />} />
          <Route path="/login" element={<AuthPage signup={false} />} />
        </Routes>

      
      </BrowserRouter>
    </main>
  );
}

export default App;