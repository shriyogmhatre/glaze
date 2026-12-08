export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  status: "active" | "draft" | "archived";
  featured: boolean;
  tag?: string;
  colors: string[];
  images: { url: string; storageId?: string; mediaId?: string; alt: string }[];
};
export type Category = {
  id: string;
  name: string;
  subtitle: string;
  image: string;
};
export type Offer = {
  id: string;
  code: string;
  percent: number;
  expires: string;
  active: boolean;
};
export type CelebrityPost = {
  id: string;
  name: string;
  handle: string;
  caption: string;
  image: string;
};
export type Booking = {
  id: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  status: "pending" | "confirmed" | "cancelled";
};
export type Settings = {
  announcement: string;
  acceptingBookings: boolean;
  heroTitle?: string;
  heroAccent?: string;
  heroTail?: string;
  heroDescription?: string;
  heroMediaId?: string;
  heroMediaUrl?: string;
};
export type Catalog = {
  products: Product[];
  categories: Category[];
  posts: CelebrityPost[];
  settings: Settings;
};
export type Dashboard = Catalog & {
  offers: Offer[];
  bookings: Booking[];
  videos?: import("./tutorial-media").TutorialVideo[];
};
export type CartItem = { productId: string; quantity: number };
export type ProductInput = Omit<Product, "id">;
