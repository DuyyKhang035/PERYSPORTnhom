const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env.local') });
const mongoose = require('mongoose');
const { listUploadFiles, resolveColorImages } = require('./lib/product-upload-images');

<<<<<<< HEAD
=======
const HERO_BANNER_IMAGE = '/uploads/pery-sport-hero-banner.jpg';

>>>>>>> b84129a (Đã thay thế ảnh sản phẩm + banner lại như mới)
async function syncProductsInDb(conn, label, uploadFiles) {
  const col = conn.db.collection('products');
  const products = await col.find({}).toArray();
  let updated = 0;

  for (const product of products) {
    const colorPrimaryMap = new Map();
    const updatedVariants = (product.variants || []).map((variant) => {
      const urls = resolveColorImages(product.slug, variant.color, uploadFiles);
      if (urls.length === 0) return variant;

      const primaryUrl = urls[0];
      if (!colorPrimaryMap.has(variant.color)) {
        colorPrimaryMap.set(variant.color, primaryUrl);
      }

      return {
        ...variant,
        image: primaryUrl,
<<<<<<< HEAD
        images: [primaryUrl],
=======
        images: urls,
>>>>>>> b84129a (Đã thay thế ảnh sản phẩm + banner lại như mới)
      };
    });

    const productImages = Array.from(colorPrimaryMap.values());
    if (productImages.length === 0) continue;

    await col.updateOne(
      { _id: product._id },
      {
        $set: {
          images: productImages,
          variants: updatedVariants,
          updatedAt: new Date(),
        },
      }
    );
    updated++;
  }

  console.log(`[${label}] Updated product images from /uploads/: ${updated}/${products.length} products`);
}

<<<<<<< HEAD
=======
async function syncBannersInDb(conn, label) {
  const result = await conn.db.collection('banners').updateMany(
    {},
    {
      $set: {
        desktopImage: HERO_BANNER_IMAGE,
        mobileImage: HERO_BANNER_IMAGE,
        updatedAt: new Date(),
      },
    }
  );

  console.log(`[${label}] Updated banner images from uploads: ${result.modifiedCount}`);
}

>>>>>>> b84129a (Đã thay thế ảnh sản phẩm + banner lại như mới)
async function main() {
  const uploadFiles = listUploadFiles();

  const atlasUri = process.env.MONGODB_URI;
  if (!atlasUri) {
    throw new Error('MONGODB_URI is required in backend/.env.local');
  }

  const atlasConn = await mongoose
    .createConnection(atlasUri, { dbName: 'pery_sport', serverSelectionTimeoutMS: 10000 })
    .asPromise();
  try {
    await syncProductsInDb(atlasConn, 'Atlas', uploadFiles);
<<<<<<< HEAD
=======
    await syncBannersInDb(atlasConn, 'Atlas');
>>>>>>> b84129a (Đã thay thế ảnh sản phẩm + banner lại như mới)
  } finally {
    await atlasConn.close();
  }

  const localUri = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/pery_sport';
  if (localUri !== atlasUri) {
    try {
      const localConn = await mongoose
        .createConnection(localUri, { dbName: 'pery_sport', serverSelectionTimeoutMS: 1500 })
        .asPromise();
      try {
        await syncProductsInDb(localConn, 'Local', uploadFiles);
<<<<<<< HEAD
=======
        await syncBannersInDb(localConn, 'Local');
>>>>>>> b84129a (Đã thay thế ảnh sản phẩm + banner lại như mới)
      } finally {
        await localConn.close();
      }
    } catch (err) {
      console.log(`[Local] Skipped (${err.message})`);
    }
  }
}

main().catch((err) => {
  console.error('Sync product images failed:', err);
  process.exit(1);
});
