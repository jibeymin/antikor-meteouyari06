import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";

export default function MainLayout({ children, activePage }) {
  return (
    <div className="page-shell">
      <Navbar activePage={activePage} />

      <main className="page-content">
        <div className="container">{children}</div>
      </main>

      <Footer />
    </div>
  );
}
