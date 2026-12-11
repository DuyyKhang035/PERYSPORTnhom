require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');
const { listUploadFiles, resolveColorImages } = require('./lib/product-upload-images');

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error('MONGODB_URI is required in backend/.env.local');
}

const colorsConfig = [
  { name: 'Đen Navy', code: '#10243A', prefix: 'DE' },
  { name: 'Cam Pery', code: '#F97316', prefix: 'CA' },
  { name: 'Trắng Xám', code: '#E2E8F0', prefix: 'TR' },
  { name: 'Xanh Cobalt', code: '#1D4ED8', prefix: 'XC' },
  { name: 'Đỏ Ruby', code: '#DC2626', prefix: 'DR' },
];

const sizes = ['39', '40', '41', '42', '43'];

async function update5Colors() {
  const uploadFiles = listUploadFiles();
  await mongoose.connect(uri);

  try {
    const productsCollection = mongoose.connection.collection('products');
    const products = await productsCollection.find({}).toArray();
    let updatedCount = 0;
    let skippedCount = 0;

    for (const product of products) {
      const colorImages = colorsConfig.map((color) =>
        resolveColorImages(product.slug, color.name, uploadFiles)
      );
      const missingColors = colorsConfig.filter(
        (_color, index) => colorImages[index].length === 0
      );

      if (missingColors.length > 0) {
        console.warn(
          `Skipped "${product.name}" (${product.slug}): no uploaded images for ${missingColors
            .map((color) => color.name)
            .join(', ')}.`
        );
        skippedCount++;
        continue;
      }

      const basePrice = product.originalPrice || product.salePrice || 1500000;
      const allImages = colorImages.map((images) => images[0]);
      const newVariants = [];
      const skuPrefix = product.slug.toUpperCase().substring(0, 8).replace(/[^A-Z0-9]/g, '');

      for (const [colorIndex, color] of colorsConfig.entries()) {
        for (const size of sizes) {
          const oldVariant = product.variants?.find(
            (variant) => variant.color === color.name && String(variant.size) === String(size)
          );
          const stock = oldVariant ? oldVariant.stock : Math.floor(Math.random() * 15) + 12;

          newVariants.push({
            color: color.name,
            colorCode: color.code,
            size,
            sku: `${skuPrefix}-${color.prefix}-${size}`,
            price: product.salePrice || basePrice,
            originalPrice: product.originalPrice || Math.round(basePrice * 1.15),
            stock: stock > 0 ? stock : 15,
            image: allImages[colorIndex],
            images: colorImages[colorIndex],
            _id: oldVariant?._id || new mongoose.Types.ObjectId(),
          });
        }
      }

      await productsCollection.updateOne(
        { _id: product._id },
        {
          $set: {
            images: allImages,
            variants: newVariants,
          },
        }
      );

      updatedCount++;
      console.log(
        `✔ [${updatedCount}/${products.length}] "${product.name}" (${product.slug}) -> 5 colors using uploaded images.`
      );
    }

    console.log(
      `Updated ${updatedCount} product(s); skipped ${skippedCount} without complete uploaded color images.`
    );
  } finally {
    await mongoose.disconnect();
  }
}

update5Colors().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
