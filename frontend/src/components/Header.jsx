import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/useCart";
import { useAuth } from "../context/useAuth";
import { useProducts } from "../hooks/useProducts";
import { API_URL } from "../lib/config";

const API = API_URL;

const navLinks = [
  { label: "MỚI", to: "/san-pham" },
  { label: "SALE BLACK FRIDAY", to: "/san-pham" },
  { label: "GIÀY DA NAM", to: "/san-pham", menu: true },
  { label: "DÉP NAM", to: "/san-pham" },
  { label: "PHỤ KIỆN", to: "/san-pham" },
  { label: "BỘ SƯU TẬP", to: "/san-pham" },
  { label: "LIZSHOOS", to: "/gioi-thieu" },
  { label: "BLOGS", to: "/gioi-thieu" },
];

const shoeCategories = [
  "Lười Moccasin",
  "Lười Loafer",
  "Giày Derby",
  "Sneaker",
  "Boot",
  "Sục",
  "Bucks",
  "Giày Bigsize",
  "Giày đế cao",
  "Premium Limited",
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const { cart } = useCart();
  const { user, token, isLoggedIn, logout } = useAuth();
  const { products } = useProducts();
  const navigate = useNavigate();
  const userMenuRef = useRef(null);
  const searchRef = useRef(null);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const [unread, setUnread] = useState(0);

  const searchResults = searchQ.trim().length > 1
    ? products.filter((p) =>
        p.name.toLowerCase().includes(searchQ.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchQ.toLowerCase())
      ).slice(0, 5)
    : [];

  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !token) return;
    const fetchUnread = () =>
      fetch(`${API}/notifications`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((data) => Array.isArray(data) && setUnread(data.filter((n) => !n.is_read).length))
        .catch(() => {});
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [isLoggedIn, token]);

  useEffect(() => {
    function handleClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white text-[#171717]">
      <div className="border-b border-[#e7e5e4]">
        <div className="section-shell flex h-9 items-center justify-between text-[10px] sm:text-xs">
          <Link to="/san-pham" className="font-medium tracking-wide hover:text-[#a61d2d]">
            SALE BLACK FRIDAY UP TO 70%
          </Link>
          <div className="hidden items-center gap-4 sm:flex">
            <Link to="/gioi-thieu" className="hover:text-[#a61d2d]">Về Lizshoos</Link>
            <span className="h-3 border-l border-[#d6d3d1]" />
            <Link to="/don-hang" className="hover:text-[#a61d2d]">Tìm đơn hàng</Link>
            <span className="h-3 border-l border-[#d6d3d1]" />
            <Link to="/lien-he" className="hover:text-[#a61d2d]">Tìm cửa hàng</Link>
          </div>
        </div>
      </div>

      <div className="flex h-[72px] items-center justify-center border-b border-[#f1f0ee]">
        <Link to="/" className="font-hero text-4xl leading-none tracking-[0.12em] text-black sm:text-[42px]">
          LIZSHOOS<sup className="ml-0.5 align-top text-[10px] font-sans tracking-normal">®</sup>
        </Link>
      </div>

      <div
        className="relative border-b border-[#e8e7e5] bg-white"
        onMouseLeave={() => setMegaMenuOpen(false)}
      >
        <div className="section-shell flex h-[54px] items-center justify-between gap-5">
          <Link to="/" className="hidden text-lg font-semibold md:block" aria-label="Lizshoos home">◇</Link>

          <nav className="hidden h-full flex-1 items-center justify-center gap-5 lg:flex xl:gap-8">
            {navLinks.map(({ label, to, menu }) => (
              <Link
                key={label}
                to={to}
                onMouseEnter={() => setMegaMenuOpen(Boolean(menu))}
                onFocus={() => setMegaMenuOpen(Boolean(menu))}
                className="flex h-full items-center border-b-2 border-transparent text-[11px] font-semibold tracking-wide transition hover:border-[#171717] hover:text-[#a61d2d]"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="relative" ref={searchRef}>
              <button
                onClick={() => {
                  setSearchOpen(!searchOpen);
                  setSearchQ("");
                }}
                className="flex h-9 w-8 items-center justify-center text-[#292524] hover:text-[#a61d2d]"
                aria-label="Tìm kiếm"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>

              {searchOpen && (
                <div className="absolute right-0 top-11 z-50 w-72">
                  <input
                    autoFocus
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Tìm sản phẩm..."
                    className="w-full border border-[#e7e5e4] bg-white px-4 py-3 text-sm outline-none shadow-lg placeholder:text-[#8b8178]"
                  />
                  {searchResults.length > 0 && (
                    <div className="mt-1 overflow-hidden border border-[#e7e5e4] bg-white shadow-lg">
                      {searchResults.map((p) => (
                        <Link
                          key={p.id}
                          to={`/san-pham/${p.id}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQ("");
                          }}
                          className="flex items-center gap-3 border-b border-[#f3f1ef] px-4 py-3 last:border-0 hover:bg-[#faf9f7]"
                        >
                          <img src={p.image} alt={p.name} className="h-10 w-10 bg-[#f4f1ed] object-cover p-1" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold">{p.name}</p>
                            <p className="text-[10px] text-[#7a706a]">{p.brand} — {p.price.toLocaleString("vi-VN")}₫</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                  {searchQ.trim().length > 1 && searchResults.length === 0 && (
                    <div className="mt-1 border border-[#e7e5e4] bg-white px-4 py-3 text-xs text-[#7a706a] shadow-lg">
                      Không tìm thấy sản phẩm
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative" ref={userMenuRef}>
              {isLoggedIn ? (
                <>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f4f3] text-xs font-bold"
                    aria-label="Tài khoản"
                  >
                    {user.full_name?.[0]?.toUpperCase() ?? "U"}
                  </button>
                  {userMenuOpen && (
                    <div className="absolute right-0 top-10 z-50 w-52 overflow-hidden border border-[#e7e5e4] bg-white shadow-lg">
                      <div className="border-b border-[#f1ece5] px-4 py-3">
                        <p className="truncate text-xs font-bold">{user.full_name}</p>
                        <p className="truncate text-[10px] text-[#7d7269]">{user.email}</p>
                      </div>
                      <Link to="/ca-nhan" onClick={() => setUserMenuOpen(false)} className="block border-b border-[#f1ece5] px-4 py-3 text-xs hover:bg-[#faf9f7]">Trang cá nhân</Link>
                      {["admin", "manager"].includes(user.role) && (
                        <Link to="/admin" onClick={() => setUserMenuOpen(false)} className="block border-b border-[#f1ece5] px-4 py-3 text-xs hover:bg-[#faf9f7]">Trang quản trị</Link>
                      )}
                      <Link to="/don-hang" onClick={() => setUserMenuOpen(false)} className="flex items-center justify-between border-b border-[#f1ece5] px-4 py-3 text-xs hover:bg-[#faf9f7]">
                        <span>Đơn hàng của tôi</span>
                        {unread > 0 && <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] text-white">{unread}</span>}
                      </Link>
                      <button onClick={handleLogout} className="w-full px-4 py-3 text-left text-xs text-red-600 hover:bg-red-50">Đăng xuất</button>
                    </div>
                  )}
                </>
              ) : (
                <Link to="/dang-nhap" className="hidden text-[10px] font-semibold tracking-wide hover:text-[#a61d2d] xl:block">ĐĂNG NHẬP</Link>
              )}
            </div>

            <Link to="/cart" className="relative flex h-9 w-8 items-center justify-center" aria-label="Giỏ hàng">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M6 4 3 7v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-3-3z" />
                <path d="M3 7h18M9 11a3 3 0 0 0 6 0" />
              </svg>
              {totalItems > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#a61d2d] px-1 text-[9px] font-bold text-white">{totalItems}</span>}
            </Link>

            <button className="text-[#17120d] lg:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="Mở menu">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                {isMenuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
              </svg>
            </button>
          </div>
        </div>

        {megaMenuOpen && (
          <div className="absolute left-0 right-0 top-full hidden border-t border-[#eee] bg-white shadow-[0_16px_30px_rgba(0,0,0,0.12)] lg:block">
            <div className="section-shell grid grid-cols-5 gap-x-6 gap-y-5 py-6 xl:grid-cols-10">
              {shoeCategories.map((category, index) => {
                const product = products[index % Math.max(products.length, 1)];
                return (
                  <Link
                    key={category}
                    to="/san-pham"
                    onClick={() => setMegaMenuOpen(false)}
                    className="group flex min-w-0 flex-col items-center gap-2 text-center"
                  >
                    <div className="flex h-[68px] w-full items-center justify-center overflow-hidden bg-[#f5f5f4]">
                      {product?.image && <img src={product.image} alt="" className="h-full w-full object-contain p-1 transition-transform group-hover:scale-105" />}
                    </div>
                    <span className="text-xs text-[#57534e] group-hover:text-[#a61d2d]">{category}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {isMenuOpen && (
        <div className="max-h-[calc(100vh-160px)] overflow-y-auto border-t border-[#e7e5e4] bg-white lg:hidden">
          <nav className="flex flex-col px-6">
            {navLinks.map(({ label, to }) => (
              <Link
                key={label}
                to={to}
                onClick={() => setIsMenuOpen(false)}
                className="border-b border-[#f0efed] py-3 text-xs font-semibold tracking-wide text-[#292524]"
              >
                {label}
              </Link>
            ))}
            {!isLoggedIn && (
              <Link to="/dang-nhap" onClick={() => setIsMenuOpen(false)} className="py-3 text-xs font-semibold text-[#292524]">
                ĐĂNG NHẬP
              </Link>
            )}
          </nav>
          <div className="flex gap-3 px-6 pb-5">
            <Link to="/lien-he" onClick={() => setIsMenuOpen(false)} className="flex-1 border border-[#e7e5e4] px-3 py-3 text-center text-xs">Liên hệ</Link>
            <Link to="/don-hang" onClick={() => setIsMenuOpen(false)} className="flex-1 border border-[#e7e5e4] px-3 py-3 text-center text-xs">Đơn hàng {unread > 0 ? `(${unread})` : ""}</Link>
          </div>
        </div>
      )}
    </header>
  );
}
