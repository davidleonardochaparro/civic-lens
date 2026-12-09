import "./App.css";
import Auth from "./components/Auth/Auth.tsx";
import Home from "./components/Home/Home.tsx";
import NotFound from "./components/NotFound/NotFound.tsx";
import { Navigate, Route, Routes } from "react-router";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/auth" element={<Auth />}>
          <Route path="/auth/:logRoute" element={<Auth />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
