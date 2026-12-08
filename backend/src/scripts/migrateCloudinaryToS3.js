import path from 'node:path';
import { env } from '../config/env.js';
import { query, closePool } from '../config/db.js';
import { isCloudinaryUrl, uploadImage } from '../services/s3.service.js';

const TABLES = [
  {
    table: 'products',
    folder: 'products',
    labelCol: 'name',
    hasPublicIdCol: true,
  },
  {
    table: 'categories',
    folder: 'categories',
    labelCol: 'name',
    hasPublicIdCol: true,
  },
  {
    table: 'gallery_images',
    folder: 'gallery',
    labelCol: 'title',
    hasPublicIdCol: true,
  },
  {
    table: 'announcements',
    folder: 'announcements',
    labelCol: 'title',
    hasPublicIdCol: false,
  },
];

function normalizeMimeType(contentTypeHeader, url) {
  const raw = contentTypeHeader?.split(';')[0]?.trim().toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (raw === 'image/jpeg' || raw === 'image/png' || raw === 'image/webp') {
    return raw;
  }

  const ext = path.extname(new URL(url).pathname).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';

  return raw || 'application/octet-stream';
}

function getOriginalFilename(url, fallbackName) {
  try {
    const pathname = new URL(url).pathname;
    const base = path.basename(pathname);
    return base || `${fallbackName}.jpg`;
  } catch {
    return `${fallbackName}.jpg`;
  }
}

async function downloadImage(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText} fetching ${url}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mimetype = normalizeMimeType(response.headers.get('content-type'), url);
  const originalname = getOriginalFilename(url, 'migrated-image');

  return {
    buffer,
    mimetype,
    size: buffer.length,
    originalname,
  };
}

async function migrateTable(config, { dryRun }) {
  const { table, folder, labelCol, hasPublicIdCol } = config;
  const selectCols = hasPublicIdCol
    ? `id, ${labelCol} AS label, image_url, cloudinary_public_id`
    : `id, ${labelCol} AS label, image_url`;

  const { rows } = await query(
    `SELECT ${selectCols}
     FROM ${table}
     WHERE image_url IS NOT NULL AND TRIM(image_url) <> ''
     ORDER BY id ASC;`
  );

  const stats = { table, totalWithImage: rows.length, migrated: 0, skipped: 0, failed: 0 };

  console.log(`\n[MIGRATE] Checking table "${table}" (${rows.length} rows with image_url)...`);

  for (const row of rows) {
    const label = row.label || row.id;

    if (!isCloudinaryUrl(row.image_url)) {
      stats.skipped += 1;
      console.log(`  [SKIP] ${table}:${row.id} (${label}) — not a Cloudinary URL`);
      continue;
    }

    if (dryRun) {
      stats.migrated += 1;
      console.log(`  [DRY-RUN] Would migrate ${table}:${row.id} (${label}) -> s3://${env.aws.s3BucketName}/${folder}/...`);
      continue;
    }

    try {
      const downloaded = await downloadImage(row.image_url);
      const uploaded = await uploadImage({
        ...downloaded,
        folder,
      });

      if (hasPublicIdCol) {
        await query(
          `UPDATE ${table}
           SET image_url = $1, cloudinary_public_id = $2, updated_at = NOW()
           WHERE id = $3;`,
          [uploaded.secureUrl, uploaded.key, row.id]
        );
      } else {
        await query(
          `UPDATE ${table}
           SET image_url = $1, updated_at = NOW()
           WHERE id = $2;`,
          [uploaded.secureUrl, row.id]
        );
      }

      stats.migrated += 1;
      console.log(`  [OK] ${table}:${row.id} (${label}) -> ${uploaded.secureUrl}`);
    } catch (error) {
      stats.failed += 1;
      console.error(`  [FAIL] ${table}:${row.id} (${label}): ${error.message}`);
    }
  }

  return stats;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === 'true';

  console.log('============================================================');
  console.log(`Frosty Pearls: Cloudinary -> S3/CloudFront Migration`);
  console.log(`Mode:       ${dryRun ? 'DRY RUN (no uploads or DB writes)' : 'LIVE'}`);
  console.log(`Bucket:     ${env.aws.s3BucketName || '(not set)'}`);
  console.log(`Region:     ${env.aws.region}`);
  console.log(`CloudFront: ${env.aws.cloudfrontUrl || '(not set)'}`);
  console.log('============================================================');

  if (!dryRun && (!env.aws.s3BucketName || !env.aws.cloudfrontUrl)) {
    console.error('[MIGRATE ERROR] S3_BUCKET_NAME and CLOUDFRONT_URL must be configured for a live migration.');
    process.exitCode = 1;
    await closePool();
    return;
  }

  const allStats = [];

  try {
    for (const tableConfig of TABLES) {
      const stats = await migrateTable(tableConfig, { dryRun });
      allStats.push(stats);
    }

    const totals = allStats.reduce(
      (acc, s) => ({
        totalWithImage: acc.totalWithImage + s.totalWithImage,
        migrated: acc.migrated + s.migrated,
        skipped: acc.skipped + s.skipped,
        failed: acc.failed + s.failed,
      }),
      { totalWithImage: 0, migrated: 0, skipped: 0, failed: 0 }
    );

    console.log('\n==================== MIGRATION SUMMARY =====================');
    for (const s of allStats) {
      console.log(
        `${s.table.padEnd(16)} total=${s.totalWithImage}  ${dryRun ? 'would_migrate' : 'migrated'}=${s.migrated}  skipped=${s.skipped}  failed=${s.failed}`
      );
    }
    console.log('------------------------------------------------------------');
    console.log(
      `${'TOTAL'.padEnd(16)} total=${totals.totalWithImage}  ${dryRun ? 'would_migrate' : 'migrated'}=${totals.migrated}  skipped=${totals.skipped}  failed=${totals.failed}`
    );
    console.log('============================================================');

    if (totals.failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await closePool();
  }
}

main();
