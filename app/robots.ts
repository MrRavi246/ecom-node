import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/assets/", "/media/", "/blog/", "/llms.txt"],
        disallow: [
          "/admin/",
          "/api/",
          "/config/",
          "/logs/",
          "/scratch/",
          "/cart",
          "/checkout",
          "/profile",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/verify-otp",
          "/cart-action.php",
          "/create_order.php",
          "/verify_payment.php",
          "/webhook.php",
          "/process_address.php",
          "/process_checkout.php",
          "/process_distributor.php",
          "/process_forgot_password.php",
          "/process_login.php",
          "/process_profile_update.php",
          "/process_register.php",
          "/process_resend_otp.php",
          "/process_reset_password.php",
          "/process_review.php",
          "/process_verify_otp.php",
          "/process_wishlist.php",
          "/login.php",
          "/register.php",
          "/forgot-password.php",
          "/reset-password.php",
          "/verify-otp.php",
          "/checkout.php",
          "/cart.php",
          "/profile.php",
          "/order-success.php",
        ],
      },
    ],
    sitemap: "https://pureera.co.in/sitemap.xml",
  };
}

