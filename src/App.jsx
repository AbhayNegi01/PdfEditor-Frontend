import { Outlet, useLocation } from "react-router-dom";
import "./utils/pdfWorker";
import Header from "./components/header/Header";
import Footer from "./components/footer/Footer";

const App = () => {
  const location = useLocation();
  const isEditorRoute = location.pathname.startsWith("/edit");

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
      {!isEditorRoute && <Footer />}
    </div>
  );
};

export default App;
