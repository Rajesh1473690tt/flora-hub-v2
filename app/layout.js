import "./globals.css";
export const metadata = { title: "FLORA HUB", description: "AI chat, music, video and images in one place." };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#04050d" };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
