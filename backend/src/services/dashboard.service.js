import { query } from '../config/db.js';

export async function getDashboardStats() {
  const countsSql = `
    SELECT
      (SELECT COUNT(*)::int FROM products) AS products_total,
      (SELECT COUNT(*)::int FROM products WHERE is_active = true) AS products_active,
      (SELECT COUNT(*)::int FROM products WHERE is_active = true AND is_available = true) AS products_available,
      (SELECT COUNT(*)::int FROM products WHERE is_active = true AND is_featured = true) AS products_featured,

      (SELECT COUNT(*)::int FROM categories) AS categories_total,
      (SELECT COUNT(*)::int FROM categories WHERE is_active = true) AS categories_active,

      (SELECT COUNT(*)::int FROM announcements) AS announcements_total,
      (SELECT COUNT(*)::int FROM announcements WHERE is_active = true) AS announcements_active,
      (SELECT COUNT(*)::int FROM announcements
        WHERE is_active = true
          AND (start_at IS NULL OR start_at <= NOW())
          AND (expires_at IS NULL OR expires_at > NOW())
      ) AS announcements_live,

      (SELECT COUNT(*)::int FROM gallery_images) AS gallery_total,
      (SELECT COUNT(*)::int FROM gallery_images WHERE is_active = true) AS gallery_active,

      (SELECT COUNT(*)::int FROM reviews) AS reviews_total,
      (SELECT COUNT(*)::int FROM reviews WHERE is_published = true) AS reviews_published,
      (SELECT COUNT(*)::int FROM reviews WHERE is_published = true AND is_featured = true) AS reviews_featured;
  `;

  const recentProductsSql = `
    SELECT id, name, slug, price, price_tag, is_active, is_available, is_featured, created_at
    FROM products
    ORDER BY created_at DESC
    LIMIT 5;
  `;

  const recentReviewsSql = `
    SELECT id, customer_name, rating, source, is_published, is_featured, created_at
    FROM reviews
    ORDER BY created_at DESC
    LIMIT 5;
  `;

  const recentAnnouncementsSql = `
    SELECT id, title, is_active, start_at, expires_at, created_at
    FROM announcements
    ORDER BY created_at DESC
    LIMIT 5;
  `;

  const [countsRes, recentProductsRes, recentReviewsRes, recentAnnouncementsRes] =
    await Promise.all([
      query(countsSql),
      query(recentProductsSql),
      query(recentReviewsSql),
      query(recentAnnouncementsSql),
    ]);

  const c = countsRes.rows[0];

  return {
    counts: {
      products: {
        total: c.products_total,
        active: c.products_active,
        available: c.products_available,
        featured: c.products_featured,
      },
      categories: {
        total: c.categories_total,
        active: c.categories_active,
      },
      announcements: {
        total: c.announcements_total,
        active: c.announcements_active,
        live: c.announcements_live,
      },
      gallery_images: {
        total: c.gallery_total,
        active: c.gallery_active,
      },
      reviews: {
        total: c.reviews_total,
        published: c.reviews_published,
        featured: c.reviews_featured,
      },
    },
    recent: {
      products: recentProductsRes.rows,
      reviews: recentReviewsRes.rows,
      announcements: recentAnnouncementsRes.rows,
    },
  };
}

