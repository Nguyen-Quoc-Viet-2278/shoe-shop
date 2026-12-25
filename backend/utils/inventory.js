function parseVariants(value) {
  try {
    const variants = JSON.parse(value || "[]");
    return Array.isArray(variants) ? variants : [];
  } catch {
    return [];
  }
}

async function reserveStock(queryTx, product, item) {
  const variants = parseVariants(product.variants);
  if (variants.length) {
    const variantIndex = variants.findIndex((variant) =>
      Number(variant.size) === item.size && (variant.color || "") === (item.color || "")
    );
    if (variantIndex < 0 || Number(variants[variantIndex].stock) < item.quantity) {
      const error = new Error(`Sản phẩm ${product.name} không đủ tồn kho cho size/màu đã chọn`);
      error.status = 409;
      throw error;
    }
    variants[variantIndex] = { ...variants[variantIndex], stock: Number(variants[variantIndex].stock) - item.quantity };
    const stock = variants.reduce((total, variant) => total + Number(variant.stock || 0), 0);
    await queryTx("UPDATE products SET variants = ?, stock = ? WHERE id = ?", [
      JSON.stringify(variants), stock, product.id,
    ]);
    return;
  }

  if (Number(product.stock) < item.quantity) {
    const error = new Error(`Sản phẩm ${product.name} không đủ tồn kho`);
    error.status = 409;
    throw error;
  }
  await queryTx("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?", [
    item.quantity, product.id, item.quantity,
  ]);
}

async function releaseOrderStock(queryTx, orderId) {
  const [items] = await queryTx(
    "SELECT product_id, quantity, size, color FROM order_items WHERE order_id = ?",
    [orderId]
  );
  for (const item of items) {
    if (!item.product_id) continue;
    const [products] = await queryTx(
      "SELECT id, stock, variants FROM products WITH (UPDLOCK, ROWLOCK) WHERE id = ?",
      [item.product_id]
    );
    if (!products.length) continue;
    const product = products[0];
    const variants = parseVariants(product.variants);
    const variantIndex = variants.findIndex((variant) =>
      Number(variant.size) === Number(item.size) && (variant.color || "") === (item.color || "")
    );
    if (variantIndex >= 0) {
      variants[variantIndex] = {
        ...variants[variantIndex],
        stock: Number(variants[variantIndex].stock || 0) + Number(item.quantity),
      };
      const stock = variants.reduce((total, variant) => total + Number(variant.stock || 0), 0);
      await queryTx("UPDATE products SET variants = ?, stock = ? WHERE id = ?", [
        JSON.stringify(variants), stock, product.id,
      ]);
    } else if (variants.length) {
      variants.push({
        size: Number(item.size),
        color: item.color || "",
        stock: Number(item.quantity),
      });
      const stock = variants.reduce((total, variant) => total + Number(variant.stock || 0), 0);
      await queryTx("UPDATE products SET variants = ?, stock = ? WHERE id = ?", [
        JSON.stringify(variants), stock, product.id,
      ]);
    } else {
      await queryTx("UPDATE products SET stock = stock + ? WHERE id = ?", [item.quantity, product.id]);
    }
  }
}

module.exports = { reserveStock, releaseOrderStock };
