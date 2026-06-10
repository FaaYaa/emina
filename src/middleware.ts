export { default } from "next-auth/middleware";

export const config = {
  matcher: ["/home/:path*", "/search/:path*", "/anime/:path*", "/profile/:path*", "/friends/:path*"],
};
